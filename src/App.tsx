import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, updateProfile, User } from 'firebase/auth';
import { auth } from './firebase';
import {
  DEFAULT_PREFERENCES,
  EMPTY_USER_PROFILE,
  getLocalDateKey,
  MOOD_DEFINITIONS,
} from './data/demoStore';
import {
  AppRoute,
  JournalEntry,
  JournalTag,
  MoodLevel,
  PersonalizedWeeklyInsights,
  PrivacyPreferences,
  SmallWin,
  ToastMessage,
  UserProfile,
} from './types/moodmate';
import {
  buildMoodSignalsSignature,
  fetchPersonalizedAiInsights,
} from './utils/aiInsightsService';
import {
  loadUserProfileFromFirestore,
  loadUserSettingsFromFirestore,
  logoutFirebaseUser,
  updateFirestoreUserProfile,
} from './utils/authService';
import {
  createFirestoreEntry,
  deleteAllUserJournalData,
  deleteFirestoreEntry,
  deleteStandaloneSmallWin,
  getJournalErrorMessage,
  saveUserWorkspaceSettings,
  subscribeToUserEntries,
  subscribeToUserSmallWins,
  updateFirestoreEntry,
  upsertStandaloneSmallWin,
} from './utils/journalService';
import { AppShell, BrandMark } from './components/AppShell';
import { ToastContainer } from './components/ToastContainer';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { CheckInPage } from './pages/CheckInPage';
import { JournalPage } from './pages/JournalPage';
import { TrendsPage } from './pages/TrendsPage';
import { BeyondTheMoodPage } from './pages/BeyondTheMoodPage';
import { PrivacyPage } from './pages/PrivacyPage';

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => ({
    ...EMPTY_USER_PROFILE,
  }));
  const [preferences, setPreferences] = useState<PrivacyPreferences>(() => ({
    ...DEFAULT_PREFERENCES,
  }));
  const [weeklyTakeaway, setWeeklyTakeaway] = useState<string>('');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [standaloneSmallWins, setStandaloneSmallWins] = useState<SmallWin[]>([]);
  const [isLoadingEntries, setIsLoadingEntries] = useState<boolean>(false);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [subscriptionNonce, setSubscriptionNonce] = useState<number>(0);

  const [aiInsights, setAiInsights] = useState<PersonalizedWeeklyInsights | null>(null);
  const [aiInsightsSignature, setAiInsightsSignature] = useState<string>('');
  const [isLoadingAiInsights, setIsLoadingAiInsights] = useState<boolean>(false);
  const [aiInsightsError, setAiInsightsError] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [checkInPrefill, setCheckInPrefill] = useState<{
    mood?: MoodLevel;
    prompt?: string;
  }>({});
  const [highlightedEntryId, setHighlightedEntryId] = useState<string | null>(null);

  const authPendingRef = useRef(false);
  const hasResolvedInitialAuthRef = useRef(false);
  const aiRequestSeqRef = useRef(0);

  const pushToast = useCallback(
    (
      title: string,
      description?: string,
      variant: ToastMessage['variant'] = 'success'
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (isCancelled) return;

      if (!user) {
        setFirebaseUser(null);
        setProfile({ ...EMPTY_USER_PROFILE });
        setPreferences({ ...DEFAULT_PREFERENCES });
        setWeeklyTakeaway('');
        setEntries([]);
        setStandaloneSmallWins([]);
        setEntriesError(null);
        setIsLoadingEntries(false);
        aiRequestSeqRef.current += 1;
        setAiInsights(null);
        setAiInsightsSignature('');
        setAiInsightsError(null);
        setIsLoadingAiInsights(false);
        setRoute((prevRoute) =>
          prevRoute === 'landing' || prevRoute === 'auth' ? prevRoute : 'auth'
        );
        hasResolvedInitialAuthRef.current = true;
        setAuthReady(true);
        return;
      }

      if (authPendingRef.current) {
        return;
      }

      setFirebaseUser(user);

      const [loadedProfile, loadedSettings] = await Promise.all([
        loadUserProfileFromFirestore(user, 'Both'),
        loadUserSettingsFromFirestore(user.uid),
      ]);
      if (isCancelled) return;
      setProfile(loadedProfile);
      setPreferences(loadedSettings.preferences);
      setWeeklyTakeaway(loadedSettings.weeklyTakeaway);
      setRoute((prevRoute) => {
        if (!hasResolvedInitialAuthRef.current && prevRoute === 'landing') {
          return 'dashboard';
        }
        if (prevRoute === 'auth') {
          return 'dashboard';
        }
        return prevRoute;
      });

      hasResolvedInitialAuthRef.current = true;
      setAuthReady(true);
    });

    return () => {
      isCancelled = true;
      unsubscribe();
    };
  }, []);

  // Subscribe to the logged-in user's Cloud Firestore entries & small wins
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setEntries([]);
      setStandaloneSmallWins([]);
      setIsLoadingEntries(false);
      setEntriesError(null);
      return;
    }

    setIsLoadingEntries(true);
    setEntriesError(null);

    let entriesSettled = false;
    let winsSettled = false;

    const markSettled = () => {
      if (entriesSettled && winsSettled) {
        setIsLoadingEntries(false);
      }
    };

    const unsubEntries = subscribeToUserEntries(
      firebaseUser.uid,
      (loaded) => {
        entriesSettled = true;
        setEntries(loaded);
        setEntriesError(null);
        markSettled();
      },
      (err) => {
        entriesSettled = true;
        setEntriesError(
          getJournalErrorMessage(err, 'Unable to load your journal entries from Firestore.')
        );
        setIsLoadingEntries(false);
      }
    );

    const unsubWins = subscribeToUserSmallWins(
      firebaseUser.uid,
      (loadedWins) => {
        winsSettled = true;
        setStandaloneSmallWins(loadedWins);
        markSettled();
      },
      () => {
        winsSettled = true;
        markSettled();
      }
    );

    return () => {
      unsubEntries();
      unsubWins();
    };
  }, [authReady, firebaseUser, subscriptionNonce]);

  useEffect(() => {
    if (authReady && !firebaseUser && route !== 'landing' && route !== 'auth') {
      setRoute('auth');
    }
  }, [authReady, firebaseUser, route]);

  const currentMoodSignature = useMemo(
    () => buildMoodSignalsSignature(entries),
    [entries]
  );

  const loadAiInsights = useCallback(
    async (force = false) => {
      if (!firebaseUser || isLoadingEntries || entries.length === 0) {
        return;
      }
      if (!force && aiInsights && aiInsightsSignature === currentMoodSignature) {
        return;
      }

      const seq = ++aiRequestSeqRef.current;
      setIsLoadingAiInsights(true);
      setAiInsightsError(null);

      try {
        const result = await fetchPersonalizedAiInsights(
          firebaseUser,
          entries,
          profile.role
        );
        if (seq !== aiRequestSeqRef.current) return;
        setAiInsights(result);
        setAiInsightsSignature(currentMoodSignature);
      } catch (err) {
        if (seq !== aiRequestSeqRef.current) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to generate AI insights right now.';
        setAiInsightsError(message);
        if (force) {
          pushToast('AI reflection unavailable', message, 'warning');
        }
      } finally {
        if (seq === aiRequestSeqRef.current) {
          setIsLoadingAiInsights(false);
        }
      }
    },
    [
      firebaseUser,
      isLoadingEntries,
      entries,
      profile.role,
      aiInsights,
      aiInsightsSignature,
      currentMoodSignature,
      pushToast,
    ]
  );

  useEffect(() => {
    if (entries.length === 0) {
      aiRequestSeqRef.current += 1;
      setAiInsights(null);
      setAiInsightsSignature('');
      setAiInsightsError(null);
      setIsLoadingAiInsights(false);
      return;
    }

    if (
      (route === 'trends' || route === 'beyond') &&
      authReady &&
      firebaseUser &&
      !isLoadingEntries &&
      aiInsightsSignature !== currentMoodSignature &&
      !isLoadingAiInsights &&
      !aiInsightsError
    ) {
      void loadAiInsights(false);
    }
  }, [
    route,
    authReady,
    firebaseUser,
    isLoadingEntries,
    entries.length,
    aiInsightsSignature,
    currentMoodSignature,
    isLoadingAiInsights,
    aiInsightsError,
    loadAiInsights,
  ]);

  const combinedSmallWins = useMemo<SmallWin[]>(() => {
    const byDate = new Map<string, SmallWin>();

    for (const win of standaloneSmallWins) {
      if (win.text.trim()) {
        byDate.set(win.date, win);
      }
    }

    const sortedEntries = [...entries].sort(
      (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
    );
    for (const entry of sortedEntries) {
      const winText = entry.smallWin?.trim();
      if (winText) {
        byDate.set(entry.date, {
          id: entry.id,
          date: entry.date,
          text: winText,
          createdAt: entry.createdAt,
          updatedAt: entry.updatedAt,
          sourceEntryId: entry.id,
        });
      }
    }

    return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, standaloneSmallWins]);

  const navigate = useCallback(
    (target: AppRoute) => {
      if (target !== 'landing' && target !== 'auth' && !firebaseUser) {
        setRoute('auth');
        return;
      }
      setRoute(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [firebaseUser]
  );

  const handleAuthSuccess = async (
    nextProfile: UserProfile,
    mode: 'login' | 'signup'
  ) => {
    const currentUser = auth.currentUser;
    setFirebaseUser(currentUser);
    setProfile({
      ...nextProfile,
      isAuthenticated: true,
      isDemoAccount: false,
    });
    if (currentUser) {
      const settings = await loadUserSettingsFromFirestore(currentUser.uid);
      setPreferences(settings.preferences);
      setWeeklyTakeaway(settings.weeklyTakeaway);
    }
    setRoute('dashboard');
    pushToast(
      mode === 'signup'
        ? `Welcome, ${nextProfile.name.split(' ')[0]}`
        : `Welcome back, ${nextProfile.name.split(' ')[0]}`,
      'Your MoodMate workspace is ready.'
    );
  };

  const handleSignOut = async () => {
    try {
      await logoutFirebaseUser();
      setFirebaseUser(null);
      setProfile({ ...EMPTY_USER_PROFILE });
      setEntries([]);
      setStandaloneSmallWins([]);
      setWeeklyTakeaway('');
      aiRequestSeqRef.current += 1;
      setAiInsights(null);
      setAiInsightsSignature('');
      setAiInsightsError(null);
      setIsLoadingAiInsights(false);
      setRoute('landing');
      pushToast('Signed out', 'You have been signed out of MoodMate.', 'info');
    } catch {
      pushToast(
        'Sign-out failed',
        'Please check your connection and try again.',
        'warning'
      );
    }
  };

  const todayKey = getLocalDateKey(0);
  const existingTodayEntry = useMemo(
    () => entries.find((e) => e.date === todayKey) ?? null,
    [entries, todayKey]
  );

  const handleQuickMoodSave = async (mood: MoodLevel) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to save your mood check-in.');
    }
    try {
      if (existingTodayEntry) {
        await updateFirestoreEntry(firebaseUser.uid, existingTodayEntry.id, {
          mood,
        });
      } else {
        const existingWin = standaloneSmallWins.find((w) => w.date === todayKey);
        await createFirestoreEntry(firebaseUser.uid, {
          date: todayKey,
          mood,
          tags: [],
          title: `${MOOD_DEFINITIONS[mood].label} quick check-in`,
          content: `Recorded a quick ${MOOD_DEFINITIONS[mood].label.toLowerCase()} mood rating (${mood}/5) from the dashboard.`,
          smallWin: existingWin?.text ?? '',
        });
        if (existingWin) {
          await deleteStandaloneSmallWin(firebaseUser.uid, existingWin.id).catch(() => {});
        }
      }
      pushToast(
        'Today’s mood saved',
        `Recorded ${MOOD_DEFINITIONS[mood].label} (${mood}/5).`
      );
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not save today’s mood to Cloud Firestore.'
      );
      pushToast('Save failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleOpenCheckIn = (options?: { mood?: MoodLevel; prompt?: string }) => {
    setCheckInPrefill(options ?? {});
    setRoute('checkin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCheckIn = async (payload: {
    id?: string;
    date: string;
    mood: MoodLevel;
    tags: JournalTag[];
    title: string;
    content: string;
    promptUsed?: string;
    smallWin?: string;
  }) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to save your journal entry.');
    }

    try {
      const standaloneWin = standaloneSmallWins.find((w) => w.date === payload.date);
      const resolvedWin =
        payload.smallWin !== undefined
          ? payload.smallWin.trim()
          : standaloneWin?.text ?? '';

      if (payload.id) {
        await updateFirestoreEntry(firebaseUser.uid, payload.id, {
          date: payload.date,
          mood: payload.mood,
          tags: payload.tags,
          title: payload.title,
          content: payload.content,
          promptUsed: payload.promptUsed,
          smallWin: resolvedWin,
        });
      } else {
        await createFirestoreEntry(firebaseUser.uid, {
          ...payload,
          smallWin: resolvedWin,
        });
      }

      if (standaloneWin) {
        await deleteStandaloneSmallWin(firebaseUser.uid, standaloneWin.id).catch(() => {});
      }

      setCheckInPrefill({});
      setRoute('journal');
      pushToast(
        payload.id ? 'Check-in updated' : 'Check-in saved',
        `${MOOD_DEFINITIONS[payload.mood].label} (${payload.mood}/5) saved to your journal.`
      );
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Unable to save your check-in to Cloud Firestore.'
      );
      pushToast('Save failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleUpdateEntry = async (updated: JournalEntry) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to update journal entries.');
    }
    try {
      await updateFirestoreEntry(firebaseUser.uid, updated.id, {
        date: updated.date,
        mood: updated.mood,
        tags: updated.tags,
        title: updated.title,
        content: updated.content,
        promptUsed: updated.promptUsed,
        smallWin: updated.smallWin ?? '',
      });
      pushToast('Entry updated', `"${updated.title}" saved.`);
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not update this entry in Cloud Firestore.'
      );
      pushToast('Update failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to delete journal entries.');
    }
    try {
      await deleteFirestoreEntry(firebaseUser.uid, id);
      pushToast('Entry deleted', 'Removed from your Firestore journal.', 'warning');
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not delete this entry from Cloud Firestore.'
      );
      pushToast('Delete failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleSaveTakeaway = async (note: string) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to save your weekly takeaway.');
    }
    try {
      await saveUserWorkspaceSettings(firebaseUser.uid, { weeklyTakeaway: note });
      setWeeklyTakeaway(note);
      pushToast('Weekly takeaway saved');
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not save your weekly takeaway to Firestore.'
      );
      pushToast('Save failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleSaveSmallWin = async (date: string, text: string) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to record a small win.');
    }
    const cleanText = text.trim();
    const entryForDate = entries.find((e) => e.date === date);
    const hadWinBefore = combinedSmallWins.some((w) => w.date === date);

    try {
      if (entryForDate) {
        await updateFirestoreEntry(firebaseUser.uid, entryForDate.id, {
          smallWin: cleanText,
        });
        const staleStandalone = standaloneSmallWins.find((w) => w.date === date);
        if (staleStandalone) {
          await deleteStandaloneSmallWin(firebaseUser.uid, staleStandalone.id).catch(
            () => {}
          );
        }
      } else {
        const existingStandalone = standaloneSmallWins.find((w) => w.date === date);
        await upsertStandaloneSmallWin(
          firebaseUser.uid,
          date,
          cleanText,
          existingStandalone?.createdAt
        );
      }
      pushToast(
        hadWinBefore ? 'Small win updated' : 'Small win recorded',
        'Saved to your Cloud Firestore journal.'
      );
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not save your small win to Cloud Firestore.'
      );
      pushToast('Save failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleDeleteSmallWin = async (id: string) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to remove a small win.');
    }
    try {
      const matchingEntry = entries.find((e) => e.id === id);
      if (matchingEntry) {
        const entriesWithWinOnDate = entries.filter(
          (e) => e.date === matchingEntry.date && e.smallWin?.trim()
        );
        await Promise.all(
          entriesWithWinOnDate.map((e) =>
            updateFirestoreEntry(firebaseUser.uid, e.id, { smallWin: '' })
          )
        );
        const staleStandalone = standaloneSmallWins.find(
          (w) => w.date === matchingEntry.date
        );
        if (staleStandalone) {
          await deleteStandaloneSmallWin(firebaseUser.uid, staleStandalone.id);
        }
      } else {
        await deleteStandaloneSmallWin(firebaseUser.uid, id);
      }
      pushToast('Small win removed', undefined, 'warning');
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not remove this small win from Cloud Firestore.'
      );
      pushToast('Remove failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleUpdateProfile = async (next: Partial<UserProfile>) => {
    if (!firebaseUser) {
      throw new Error('Please sign in to update your profile.');
    }

    try {
      if (next.name) {
        await updateProfile(firebaseUser, { displayName: next.name });
      }
      await updateFirestoreUserProfile(firebaseUser.uid, {
        name: next.name,
        role: next.role,
      });
      setProfile((prev) => ({ ...prev, ...next }));
      pushToast('Profile updated', 'Changes saved to your account.');
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not save profile changes to Firestore.'
      );
      pushToast('Profile update failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleUpdatePreferences = async (next: Partial<PrivacyPreferences>) => {
    const merged = { ...preferences, ...next };
    setPreferences(merged);
    if (firebaseUser) {
      try {
        await saveUserWorkspaceSettings(firebaseUser.uid, { preferences: merged });
      } catch {
        pushToast(
          'Preference sync failed',
          'Could not save preference to Firestore.',
          'warning'
        );
      }
    }
  };

  const handleDeleteAllEntries = async () => {
    if (!firebaseUser) {
      throw new Error('Please sign in to delete entries.');
    }
    try {
      await deleteAllUserJournalData(firebaseUser.uid);
      pushToast(
        'All entries deleted',
        'Your Cloud Firestore journal and small wins are now empty.',
        'warning'
      );
    } catch (err) {
      const message = getJournalErrorMessage(
        err,
        'Could not delete your journal entries from Cloud Firestore.'
      );
      pushToast('Delete failed', message, 'warning');
      throw new Error(message);
    }
  };

  const handleRetryEntries = () => {
    setSubscriptionNonce((n) => n + 1);
  };

  const renderPage = () => {
    if (!authReady) {
      return (
        <div className="min-h-screen bg-[#F8F5EF] text-[#202C46] flex flex-col items-center justify-center px-4">
          <div className="flex items-center gap-3 mb-3">
            <BrandMark className="w-8 h-8" />
            <span className="font-display text-2xl font-bold tracking-tight">
              MoodMate
            </span>
          </div>
          <p className="text-sm text-[#556175]">Restoring your private session...</p>
        </div>
      );
    }

    if (route === 'landing') {
      return (
        <LandingPage
          isAuthenticated={Boolean(firebaseUser)}
          onStartJourney={() =>
            firebaseUser ? navigate('dashboard') : setRoute('auth')
          }
          onNavigate={navigate}
        />
      );
    }

    if (route === 'auth' || !firebaseUser) {
      return (
        <AuthPage
          onAuthSuccess={handleAuthSuccess}
          onAuthPendingChange={(pending) => {
            authPendingRef.current = pending;
          }}
          onBackToLanding={() => setRoute('landing')}
        />
      );
    }

    return (
      <AppShell
        activeRoute={route}
        onNavigate={navigate}
        profile={profile}
        onSignOut={handleSignOut}
        hasLoggedToday={Boolean(existingTodayEntry)}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === 'dashboard' && (
              <DashboardPage
                profile={profile}
                entries={entries}
                smallWins={combinedSmallWins}
                isLoading={isLoadingEntries}
                loadError={entriesError}
                onRetryLoad={handleRetryEntries}
                showPrompts={preferences.showPromptsOnDashboard}
                onQuickMoodSave={handleQuickMoodSave}
                onSaveSmallWin={handleSaveSmallWin}
                onOpenCheckIn={handleOpenCheckIn}
                onNavigate={navigate}
                onOpenEntryInJournal={(id) => {
                  setHighlightedEntryId(id);
                  navigate('journal');
                }}
              />
            )}

            {route === 'checkin' && (
              <CheckInPage
                existingTodayEntry={existingTodayEntry}
                existingTodaySmallWin={
                  combinedSmallWins.find((w) => w.date === todayKey)?.text ?? ''
                }
                initialMood={checkInPrefill.mood}
                initialPrompt={checkInPrefill.prompt}
                onSaveEntry={handleSaveCheckIn}
                onCancel={() => navigate('dashboard')}
              />
            )}

            {route === 'journal' && (
              <JournalPage
                entries={entries}
                isLoading={isLoadingEntries}
                loadError={entriesError}
                onRetryLoad={handleRetryEntries}
                highlightedEntryId={highlightedEntryId}
                onClearHighlight={() => setHighlightedEntryId(null)}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
                onCreateNew={() => handleOpenCheckIn()}
              />
            )}

            {route === 'trends' && (
              <TrendsPage
                entries={entries}
                isLoading={isLoadingEntries}
                loadError={entriesError}
                onRetryLoad={handleRetryEntries}
                weeklyTakeaway={weeklyTakeaway}
                onSaveTakeaway={handleSaveTakeaway}
                onOpenCheckIn={() => handleOpenCheckIn()}
                aiInsights={aiInsights}
                isLoadingAi={isLoadingAiInsights}
                aiError={aiInsightsError}
                onRefreshAi={() => void loadAiInsights(true)}
              />
            )}

            {route === 'beyond' && (
              <BeyondTheMoodPage
                entries={entries}
                smallWins={combinedSmallWins}
                isLoading={isLoadingEntries}
                loadError={entriesError}
                onRetryLoad={handleRetryEntries}
                onSaveSmallWin={handleSaveSmallWin}
                onDeleteSmallWin={handleDeleteSmallWin}
                onOpenCheckIn={handleOpenCheckIn}
                onOpenEntryInJournal={(id) => {
                  setHighlightedEntryId(id);
                  navigate('journal');
                }}
                aiInsights={aiInsights}
                isLoadingAi={isLoadingAiInsights}
                aiError={aiInsightsError}
                onRefreshAi={() => void loadAiInsights(true)}
              />
            )}

            {route === 'privacy' && (
              <PrivacyPage
                profile={profile}
                preferences={preferences}
                entries={entries}
                smallWins={combinedSmallWins}
                onUpdateProfile={handleUpdateProfile}
                onUpdatePreferences={handleUpdatePreferences}
                onDeleteAllEntries={handleDeleteAllEntries}
                onSignOut={handleSignOut}
                onNotify={(title, desc) => pushToast(title, desc)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AppShell>
    );
  };

  return (
    <>
      {renderPage()}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
