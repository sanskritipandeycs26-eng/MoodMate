import React, { useEffect, useState } from 'react';
import {
  Bell,
  Download,
  FileText,
  Trash2,
  Shield,
  LogOut,
  Check,
  User,
  Loader2,
} from 'lucide-react';
import {
  getLocalDateKey,
  MOOD_DEFINITIONS,
} from '../data/demoStore';
import {
  JournalEntry,
  PrivacyPreferences,
  SmallWin,
  UserProfile,
  UserRole,
} from '../types/moodmate';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface PrivacyPageProps {
  profile: UserProfile;
  preferences: PrivacyPreferences;
  entries: JournalEntry[];
  smallWins: SmallWin[];
  onUpdateProfile: (next: Partial<UserProfile>) => Promise<void> | void;
  onUpdatePreferences: (next: Partial<PrivacyPreferences>) => Promise<void> | void;
  onDeleteAllEntries: () => Promise<void>;
  onSignOut: () => void;
  onNotify: (title: string, description?: string) => void;
}

export const PrivacyPage: React.FC<PrivacyPageProps> = ({
  profile,
  preferences,
  entries,
  smallWins,
  onUpdateProfile,
  onUpdatePreferences,
  onDeleteAllEntries,
  onSignOut,
  onNotify,
}) => {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const [confirmAction, setConfirmAction] = useState<'deleteAll' | null>(null);

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
    setRole(profile.role);
  }, [profile.name, profile.email, profile.role]);

  const taggedCount = entries.filter((e) => e.tags.length > 0).length;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProfile) return;
    if (name.trim().length < 2) {
      setProfileError('Display name must be at least 2 characters.');
      return;
    }
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      await onUpdateProfile({
        name: name.trim(),
        role,
      });
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : 'Could not save profile changes. Please try again.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const triggerDownload = (filename: string, content: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      application: 'MoodMate – Mood and Wellness Journal',
      profile: { name: profile.name, email: profile.email, role: profile.role },
      entries,
      smallWins,
    };
    triggerDownload(
      `moodmate-journal-${getLocalDateKey(0)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    onNotify(
      'Journal exported as JSON',
      `${entries.length} entries and ${smallWins.length} small wins downloaded locally.`
    );
  };

  const handleExportMarkdown = () => {
    const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
    const sortedWins = [...smallWins].sort((a, b) => b.date.localeCompare(a.date));
    const lines = [
      `# MoodMate Journal Export`,
      `Owner: ${profile.name} (${profile.email})`,
      `Exported: ${new Date().toLocaleDateString()}`,
      '',
      ...sorted.flatMap((entry) => [
        `## ${entry.date} — ${entry.title}`,
        `Mood: ${entry.mood}/5 (${MOOD_DEFINITIONS[entry.mood].label}) | Tags: ${
          entry.tags.length ? entry.tags.join(', ') : 'None'
        }`,
        entry.promptUsed ? `Prompt: _${entry.promptUsed}_` : '',
        '',
        entry.content,
        '',
        '---',
        '',
      ]),
      ...(sortedWins.length > 0
        ? [
            `## Daily Small Wins`,
            '',
            ...sortedWins.map((win) => `- **${win.date}**: ${win.text}`),
            '',
          ]
        : []),
    ].filter((line) => line !== undefined);

    triggerDownload(
      `moodmate-journal-${getLocalDateKey(0)}.md`,
      lines.join('\n'),
      'text/markdown'
    );
    onNotify('Journal exported as Markdown', 'Readable archive downloaded.');
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div className="pb-6 border-b border-[#202C46]/10">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] tracking-tight">
          Privacy &amp; Workspace Settings
        </h1>
        <p className="text-sm text-[#556175] mt-1">
          Manage your profile, check-in reminders, Cloud Firestore storage details, and export options.
        </p>
      </div>

      {/* 1. Profile */}
      <section
        aria-labelledby="profile-settings-heading"
        className="rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#F5F1EA] border border-[#202C46]/10 p-6 sm:p-7 mm-card-shadow"
      >
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-[#238783]" />
          <h2
            id="profile-settings-heading"
            className="font-display text-lg font-semibold text-[#202C46]"
          >
            Profile
          </h2>
        </div>
        <p className="text-xs text-[#556175] mt-0.5 mb-5">
          Account details synced with your MoodMate profile · Journal entries stay local
        </p>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-name"
                className="block text-xs font-semibold text-[#556175] mb-1.5"
              >
                Display Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#202C46]/14 bg-[#F8F5EF] px-3.5 text-sm text-[#202C46] focus:bg-white focus:border-[#238783] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="block text-xs font-semibold text-[#556175] mb-1.5"
              >
                Account Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={email}
                readOnly
                className="w-full min-h-[42px] rounded-xl border border-[#202C46]/10 bg-[#EFEAE0]/70 px-3.5 text-sm text-[#556175] cursor-not-allowed focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#556175] mb-1.5">
              Focus Routine
            </span>
            <div className="flex flex-wrap gap-2">
              {(['Student', 'Working Adult', 'Both'] as UserRole[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setRole(option)}
                  aria-pressed={role === option}
                  className={`min-h-[38px] px-4 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    role === option
                      ? 'bg-[#202C46] border-[#202C46] text-white'
                      : 'bg-[#F8F5EF] border-[#202C46]/12 text-[#556175] hover:text-[#202C46]'
                  }`}
                >
                  {role === option && <Check className="w-3.5 h-3.5 text-[#74CCC8]" />}
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </div>

          {profileError && (
            <p className="text-xs text-[#A34A34]" role="alert">
              {profileError}
            </p>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={isSavingProfile}
              onClick={onSignOut}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[#202C46]/15 hover:bg-[#F8F5EF] disabled:opacity-50 text-xs font-semibold text-[#556175] hover:text-[#202C46] inline-flex items-center gap-2 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              type="submit"
              disabled={isSavingProfile}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] disabled:opacity-60 active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-2 transition-all"
            >
              {isSavingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSavingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 2. Reminders & Journal Preferences */}
      <section
        aria-labelledby="reminders-heading"
        className="rounded-3xl bg-gradient-to-br from-white via-[#FAF8FD] to-[#E9E3F5]/45 border border-[#202C46]/10 p-6 sm:p-7 space-y-5 mm-card-shadow"
      >
        <div>
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#75649D]" />
            <h2
              id="reminders-heading"
              className="font-display text-lg font-semibold text-[#202C46]"
            >
              Check-in Reminders
            </h2>
          </div>
          <p className="text-xs text-[#556175] mt-0.5">
            Reminder preferences are stored locally for your daily routine
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 py-2">
          <div>
            <p className="text-sm font-medium text-[#202C46]">
              Daily check-in reminder
            </p>
            <p className="text-xs text-[#556175]">
              Schedule a gentle evening reflection window
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.reminderEnabled}
            onClick={() => {
              const next = !preferences.reminderEnabled;
              onUpdatePreferences({ reminderEnabled: next });
              onNotify(
                next ? 'Daily reminder enabled' : 'Daily reminder paused',
                next ? `Preferred window set to ${preferences.reminderTime}` : undefined
              );
            }}
            className={`w-12 h-7 rounded-full transition-colors p-1 flex items-center shrink-0 ${
              preferences.reminderEnabled ? 'bg-[#238783] justify-end' : 'bg-[#D6D1C6] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
          </button>
        </div>

        {preferences.reminderEnabled && (
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-t border-[#202C46]/8">
            <label
              htmlFor="reminder-time"
              className="text-sm font-medium text-[#202C46]"
            >
              Preferred Reminder Time
            </label>
            <div className="flex items-center gap-2">
              {['08:30', '12:30', '20:30'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onUpdatePreferences({ reminderTime: preset });
                    onNotify('Reminder time updated', `Daily prompt window set to ${preset}.`);
                  }}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                    preferences.reminderTime === preset
                      ? 'bg-[#E4F3F2] border-[#238783] text-[#1A6A67] font-semibold'
                      : 'bg-[#F8F5EF] border-[#202C46]/12 text-[#556175]'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                id="reminder-time"
                type="time"
                value={preferences.reminderTime}
                onChange={(e) => {
                  onUpdatePreferences({ reminderTime: e.target.value });
                  onNotify('Reminder time updated', `Daily prompt window set to ${e.target.value}.`);
                }}
                className="min-h-[36px] rounded-lg border border-[#202C46]/14 bg-[#F8F5EF] px-2.5 text-xs font-mono text-[#202C46]"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#202C46]/8">
          <div>
            <p className="text-sm font-medium text-[#202C46]">
              Show reflection prompts on Dashboard
            </p>
            <p className="text-xs text-[#556175]">
              Display rotating prompt suggestions beside today&apos;s mood selector
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={preferences.showPromptsOnDashboard}
            onClick={() => {
              const next = !preferences.showPromptsOnDashboard;
              onUpdatePreferences({ showPromptsOnDashboard: next });
              onNotify(
                next ? 'Dashboard prompts enabled' : 'Dashboard prompts hidden'
              );
            }}
            className={`w-12 h-7 rounded-full transition-colors p-1 flex items-center shrink-0 ${
              preferences.showPromptsOnDashboard
                ? 'bg-[#238783] justify-end'
                : 'bg-[#D6D1C6] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
          </button>
        </div>
      </section>

      {/* 3. Data Storage Transparency & Export */}
      <section
        aria-labelledby="storage-heading"
        className="rounded-3xl bg-gradient-to-br from-[#EFEAE0] to-[#E9E3F5]/65 border border-[#202C46]/10 p-6 sm:p-7 space-y-5 mm-card-shadow"
      >
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#238783] shrink-0 mt-0.5" />
          <div>
            <h2
              id="storage-heading"
              className="font-display text-lg font-semibold text-[#202C46]"
            >
              Cloud Firestore Storage &amp; Export
            </h2>
            <p className="text-sm text-[#3A465C] mt-1 leading-relaxed">
              Your journal entries, mood ratings, tags, and small wins are stored privately in Cloud Firestore under your authenticated account. Only you can access your records, and you can export your complete archive anytime.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-2xl bg-white border border-[#202C46]/10 p-4">
            <span className="text-[11px] text-[#556175]">Saved Entries</span>
            <p className="font-display text-xl font-bold text-[#202C46] mt-0.5 tabular-nums">
              {entries.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#202C46]/10 p-4">
            <span className="text-[11px] text-[#556175]">Small Wins</span>
            <p className="font-display text-xl font-bold text-[#202C46] mt-0.5 tabular-nums">
              {smallWins.length}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#202C46]/10 p-4">
            <span className="text-[11px] text-[#556175]">Tagged Entries</span>
            <p className="font-display text-xl font-bold text-[#202C46] mt-0.5 tabular-nums">
              {taggedCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#202C46]/10 p-4">
            <span className="text-[11px] text-[#556175]">Database</span>
            <p className="font-display text-lg font-bold text-[#238783] mt-0.5">
              Firestore
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={handleExportJSON}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-[#202C46]/16 hover:bg-[#F8F5EF] text-[#202C46] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Export Markdown</span>
          </button>
        </div>
      </section>

      {/* 4. Data Deletion */}
      <section
        aria-labelledby="data-controls-heading"
        className="rounded-3xl bg-gradient-to-br from-white via-[#FFFBF9] to-[#FCEEE9]/45 border border-[#202C46]/10 p-6 sm:p-7 space-y-4 mm-card-shadow"
      >
        <div>
          <h2
            id="data-controls-heading"
            className="font-display text-lg font-semibold text-[#202C46]"
          >
            Journal Deletion
          </h2>
          <p className="text-xs text-[#556175] mt-0.5">
            Permanently remove all saved journal entries and small wins from your Firestore account
          </p>
        </div>

        {deleteError && (
          <p className="text-xs text-[#A34A34]" role="alert">
            {deleteError}
          </p>
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            disabled={isDeletingAll || (entries.length === 0 && smallWins.length === 0)}
            onClick={() => {
              setDeleteError(null);
              setConfirmAction('deleteAll');
            }}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E99A85]/50 bg-[#FCEEE9] hover:bg-[#F9DFD7] disabled:opacity-50 text-xs font-semibold text-[#A34A34] inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isDeletingAll ? 'Deleting...' : 'Delete All Journal Entries'}</span>
          </button>
        </div>
      </section>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        open={confirmAction === 'deleteAll'}
        title="Delete all journal entries?"
        description="All saved mood ratings, journal reflections, and small wins in your Cloud Firestore account will be permanently erased. Consider exporting a JSON or Markdown backup first."
        confirmLabel={isDeletingAll ? 'Deleting...' : 'Delete Everything'}
        destructive
        onCancel={() => {
          if (!isDeletingAll) setConfirmAction(null);
        }}
        onConfirm={async () => {
          if (isDeletingAll) return;
          setIsDeletingAll(true);
          try {
            await onDeleteAllEntries();
            setConfirmAction(null);
          } catch (err) {
            setDeleteError(
              err instanceof Error
                ? err.message
                : 'Failed to delete journal entries.'
            );
            setConfirmAction(null);
          } finally {
            setIsDeletingAll(false);
          }
        }}
      />
    </div>
  );
};
