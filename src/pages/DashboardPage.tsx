import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  Compass,
  Loader2,
  PenLine,
  RefreshCw,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import {
  formatLongDate,
  formatReadableDate,
  getGreetingByHour,
  getLocalDateKey,
  MOOD_DEFINITIONS,
  REFLECTION_PROMPTS,
} from '../data/demoStore';
import {
  AppRoute,
  JournalEntry,
  MoodLevel,
  SmallWin,
  UserProfile,
} from '../types/moodmate';
import { MoodGlyph } from '../components/MoodGlyph';
import { MoodSelectionCards } from '../components/MoodSelectionCards';
import {
  DashboardHeroArtwork,
  EditorialCornerMotif,
  EmptyStateIllustration,
} from '../components/WellnessIllustrations';
import { discoverMoodPatterns } from '../utils/beyondInsights';

interface DashboardPageProps {
  profile: UserProfile;
  entries: JournalEntry[];
  smallWins: SmallWin[];
  isLoading?: boolean;
  loadError?: string | null;
  onRetryLoad?: () => void;
  showPrompts: boolean;
  onQuickMoodSave: (mood: MoodLevel) => Promise<void>;
  onSaveSmallWin: (date: string, text: string) => Promise<void>;
  onOpenCheckIn: (options?: { mood?: MoodLevel; prompt?: string }) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenEntryInJournal: (entryId: string) => void;
}

const ENTRY_CARD_GRADIENT: Record<MoodLevel, string> = {
  1: 'bg-gradient-to-br from-white via-[#FBFBFD] to-[#EBEEF5]/70',
  2: 'bg-gradient-to-br from-white via-[#FCFAFE] to-[#E9E3F5]/60',
  3: 'bg-gradient-to-br from-white via-[#FEFCF8] to-[#FAF1E4]/75',
  4: 'bg-gradient-to-br from-white via-[#F9FDFC] to-[#E4F3F2]/70',
  5: 'bg-gradient-to-br from-white via-[#FFFAF8] to-[#FCEEE9]/75',
};

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  entries,
  smallWins,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  showPrompts,
  onQuickMoodSave,
  onSaveSmallWin,
  onOpenCheckIn,
  onNavigate,
  onOpenEntryInJournal,
}) => {
  const todayKey = getLocalDateKey(0);
  const [promptIndex, setPromptIndex] = useState(0);
  const [selectedQuickMood, setSelectedQuickMood] = useState<MoodLevel | null>(null);
  const [isSavingQuick, setIsSavingQuick] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickWinInput, setQuickWinInput] = useState('');
  const [isSavingWin, setIsSavingWin] = useState(false);
  const [winError, setWinError] = useState<string | null>(null);

  const todayEntry = useMemo(
    () => entries.find((e) => e.date === todayKey) ?? null,
    [entries, todayKey]
  );

  const activeMood: MoodLevel | null =
    selectedQuickMood ?? todayEntry?.mood ?? null;

  const sevenDayDays = useMemo(() => {
    const days: Array<{
      dateKey: string;
      shortDay: string;
      avgMood: number | null;
      count: number;
    }> = [];
    for (let i = 6; i >= 0; i--) {
      const key = getLocalDateKey(i);
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
      const dayEntries = entries.filter((e) => e.date === key);
      const avg =
        dayEntries.length > 0
          ? dayEntries.reduce((acc, cur) => acc + cur.mood, 0) / dayEntries.length
          : null;
      days.push({
        dateKey: key,
        shortDay: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        avgMood: avg,
        count: dayEntries.length,
      });
    }
    return days;
  }, [entries]);

  const stats = useMemo(() => {
    const last7Keys = new Set(sevenDayDays.map((d) => d.dateKey));
    const last7Entries = entries.filter((e) => last7Keys.has(e.date));
    const avg7Num =
      last7Entries.length > 0
        ? last7Entries.reduce((sum, e) => sum + e.mood, 0) / last7Entries.length
        : 0;
    const avg7 = last7Entries.length > 0 ? avg7Num.toFixed(1) : '—';

    const tagCount: Record<string, number> = {};
    for (const entry of entries) {
      for (const tag of entry.tags) {
        tagCount[tag] = (tagCount[tag] || 0) + 1;
      }
    }
    const topTagEntry = Object.entries(tagCount).sort((a, b) => b[1] - a[1])[0];

    return {
      avg7,
      avg7Num,
      totalEntries: entries.length,
      weekEntryCount: last7Entries.length,
      daysLoggedWeek: sevenDayDays.filter((d) => d.count > 0).length,
      topTag: topTagEntry ? topTagEntry[0] : 'None yet',
      topTagCount: topTagEntry ? topTagEntry[1] : 0,
    };
  }, [entries, sevenDayDays]);

  const recentEntries = useMemo(() => {
    return [...entries]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 3);
  }, [entries]);

  const todaySmallWin = useMemo(
    () => smallWins.find((w) => w.date === todayKey) ?? null,
    [smallWins, todayKey]
  );

  const leadPattern = useMemo(
    () => discoverMoodPatterns(entries)[0] ?? null,
    [entries]
  );

  const currentPrompt = REFLECTION_PROMPTS[promptIndex % REFLECTION_PROMPTS.length];

  // Radial mood equilibrium visual math
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringRatio = stats.avg7Num > 0 ? Math.min(1, stats.avg7Num / 5) : 0;
  const ringOffset = ringCircumference * (1 - ringRatio);

  const handleSaveQuick = async () => {
    if (!selectedQuickMood || isSavingQuick) return;
    setQuickError(null);
    setIsSavingQuick(true);
    try {
      await onQuickMoodSave(selectedQuickMood);
      setSelectedQuickMood(null);
    } catch (err) {
      setQuickError(
        err instanceof Error
          ? err.message
          : 'Could not save today’s mood. Please try again.'
      );
    } finally {
      setIsSavingQuick(false);
    }
  };

  return (
    <div className="space-y-7">
      {loadError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FCEEE9] border border-[#E99A85]/60 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8D3B26]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A34A34]" />
            <span>{loadError}</span>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-white border border-[#E99A85]/60 text-xs font-semibold text-[#A34A34] hover:bg-[#FFF9F7] inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Visually Striking Layered Gradient Hero + Editorial Illustration */}
      <section
        aria-label="Daily welcome overview"
        className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#FCF9F3] via-[#E9E3F5]/80 to-[#E4F3F2]/85 border border-[#202C46]/10 p-6 sm:p-8 lg:p-9 mm-elevated-shadow"
      >
        <EditorialCornerMotif
          variant="teal"
          className="absolute -left-10 -bottom-10 w-56 h-56 opacity-60 pointer-events-none"
        />

        <div className="relative z-10 grid lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A6A67]">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatLongDate(todayKey)}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-bold text-[#202C46] mt-2 tracking-tight leading-[1.12] text-balance">
              {getGreetingByHour()}, {profile.name.split(' ')[0]}
            </h1>
            <p className="mt-3 text-sm sm:text-[15px] text-[#3A465C] leading-relaxed">
              {todayEntry
                ? `You checked in today feeling ${MOOD_DEFINITIONS[todayEntry.mood].label.toLowerCase()} (${todayEntry.mood}/5). Revisit your note anytime or review your 7-day balance.`
                : `You have logged ${stats.weekEntryCount} ${
                    stats.weekEntryCount === 1 ? 'entry' : 'entries'
                  } over the past week. Take two quiet minutes to capture how today feels.`}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenCheckIn()}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-sm shadow-[#238783]/25 whitespace-nowrap"
              >
                <PenLine className="w-4 h-4" />
                <span>{todayEntry ? "Edit Today's Check-in" : 'Write Today Check-in'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('beyond')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/85 hover:bg-white border border-[#202C46]/12 text-[#202C46] text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-[#75649D]" />
                <span>Beyond the Mood</span>
              </button>
            </div>
          </div>

          {/* Editorial Illustration + Mood Equilibrium Ring */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl overflow-hidden border border-white/80 bg-white/45 backdrop-blur-sm p-3 shadow-sm">
              <DashboardHeroArtwork className="w-full h-auto block rounded-2xl" />

              {/* Floating Equilibrium Ring Plate */}
              <div className="mt-3 rounded-2xl bg-white/92 backdrop-blur-md border border-[#202C46]/8 px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="relative w-[68px] h-[68px] flex items-center justify-center shrink-0">
                    <svg
                      width="68"
                      height="68"
                      viewBox="0 0 112 112"
                      className="-rotate-90"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="dashRingGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#238783" />
                          <stop offset="60%" stopColor="#75649D" />
                          <stop offset="100%" stopColor="#E99A85" />
                        </linearGradient>
                      </defs>
                      <circle
                        cx="56"
                        cy="56"
                        r={ringRadius}
                        fill="none"
                        stroke="#E9E3F5"
                        strokeWidth="10"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={ringRadius}
                        fill="none"
                        stroke="url(#dashRingGrad)"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-base font-bold text-[#202C46] tabular-nums leading-none">
                        {stats.avg7}
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#202C46]">
                      7-Day Balance
                    </p>
                    <p className="text-[11px] text-[#556175] font-mono tabular-nums mt-0.5">
                      {stats.daysLoggedWeek}/7 days logged
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="block text-[11px] text-[#556175]">Today</span>
                  <span className="block text-xs font-semibold text-[#238783] mt-0.5">
                    {activeMood ? MOOD_DEFINITIONS[activeMood].label : 'Open'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Today's Expressive Mood Selector + Daily Reflection Prompt */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section
          aria-labelledby="today-mood-heading"
          className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#F4F0E8] border border-[#202C46]/10 p-6 sm:p-7 mm-card-shadow flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h2
                  id="today-mood-heading"
                  className="font-display text-lg font-semibold text-[#202C46]"
                >
                  How are you feeling right now?
                </h2>
                <p className="text-xs text-[#556175] mt-0.5">
                  Choose one of five calm mood states
                </p>
              </div>
              {todayEntry && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#238783]">
                  <Check className="w-3.5 h-3.5" />
                  <span>Saved for today</span>
                </span>
              )}
            </div>

            <MoodSelectionCards
              selectedMood={activeMood}
              onSelect={(lvl) => setSelectedQuickMood(lvl)}
              compact
            />
          </div>

          <div className="mt-5 pt-4 border-t border-[#202C46]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#4A566D]">
              {activeMood
                ? `${MOOD_DEFINITIONS[activeMood].label} — ${MOOD_DEFINITIONS[activeMood].description}`
                : 'Select a state above to save a quick mood check-in or open the full journal editor.'}
            </p>
            {activeMood && (
              <div className="flex items-center gap-2 shrink-0">
                {selectedQuickMood && selectedQuickMood !== todayEntry?.mood && (
                  <button
                    type="button"
                    disabled={isSavingQuick}
                    onClick={handleSaveQuick}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap disabled:opacity-70"
                  >
                    {isSavingQuick ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#74CCC8] animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5 text-[#74CCC8]" />
                    )}
                    <span>{isSavingQuick ? 'Saving...' : 'Save Quick Mood'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenCheckIn({ mood: activeMood })}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#202C46]/15 bg-white hover:bg-[#F8F5EF] text-[#202C46] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Add Note &amp; Tags</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          {quickError && (
            <p className="mt-2.5 text-xs text-[#A34A34]" role="alert">
              {quickError}
            </p>
          )}
        </section>

        {/* Daily Reflection Prompt */}
        {showPrompts ? (
          <section
            aria-labelledby="prompt-heading"
            className="lg:col-span-5 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#E9E3F5] via-[#F4F0FA] to-[#FCEEE9]/85 border border-[#75649D]/22 p-6 sm:p-7 flex flex-col justify-between mm-card-shadow"
          >
            <EditorialCornerMotif
              variant="lavender"
              className="absolute -right-6 -top-6 w-44 h-44 pointer-events-none"
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2 mb-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E3F73]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span id="prompt-heading">Daily Reflection Prompt</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPromptIndex((prev) => prev + 1)}
                  aria-label="Shuffle reflection prompt"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#4E3F73] bg-white/75 hover:bg-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>
              </div>
              <p className="font-display text-lg sm:text-[1.28rem] font-semibold text-[#202C46] leading-snug">
                “{currentPrompt}”
              </p>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-[#75649D]/18 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  onOpenCheckIn({
                    mood: activeMood ?? undefined,
                    prompt: currentPrompt,
                  })
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap"
              >
                <span>Write Response</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-[#4E3F73] font-mono tabular-nums">
                Prompt {(promptIndex % REFLECTION_PROMPTS.length) + 1}/
                {REFLECTION_PROMPTS.length}
              </span>
            </div>
          </section>
        ) : (
          <section className="lg:col-span-5 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#EFEAE0] to-[#E9E3F5]/60 border border-[#202C46]/10 p-6 sm:p-7 flex flex-col justify-between mm-card-shadow">
            <EditorialCornerMotif
              variant="navy"
              className="absolute -right-8 -bottom-8 w-40 h-40 pointer-events-none"
            />
            <div className="relative z-10">
              <h2 className="font-display text-lg font-semibold text-[#202C46]">
                Free-Write Mode
              </h2>
              <p className="text-sm text-[#4A566D] mt-2 leading-relaxed">
                Reflection prompts are turned off in Privacy Settings. Open Check-in whenever you want a blank page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="relative z-10 mt-4 self-start text-xs font-semibold text-[#238783] hover:underline"
            >
              Adjust prompt preference
            </button>
          </section>
        )}
      </div>

      {/* Visually Distinct Statistics + Weekly Overview Chart */}
      <section aria-labelledby="weekly-overview-heading" className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4">
          {/* Stat 1: Deep Navy Hero Stat */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#202C46] via-[#24324F] to-[#1A4E53] text-white p-5 flex flex-col justify-between mm-card-hover">
            <EditorialCornerMotif
              variant="teal"
              className="absolute -right-8 -top-8 w-32 h-32 opacity-40 pointer-events-none"
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs text-[#C6D0E1]">
                <Activity className="w-3.5 h-3.5 text-[#74CCC8]" />
                <span>7-Day Average</span>
              </span>
              <span className="text-[11px] font-mono text-[#74CCC8] tabular-nums">
                {stats.daysLoggedWeek}/7 days
              </span>
            </div>
            <div className="relative z-10 mt-3 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-bold tabular-nums">
                  {stats.avg7}
                </span>
                <span className="text-xs text-[#A5B1C7] tabular-nums">/ 5.0</span>
              </div>
              <div className="w-24 h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#74CCC8] to-[#E99A85]"
                  style={{ width: `${Math.min(100, (stats.avg7Num / 5) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Stat 2: Lavender Silk Entry Counter */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FAF8FD] via-white to-[#E9E3F5]/80 border border-[#75649D]/20 p-5 flex flex-col justify-between mm-card-hover">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#4E3F73] font-medium">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Total Journal Entries</span>
            </span>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="font-display text-3xl font-bold text-[#202C46] tabular-nums">
                {stats.totalEntries}
              </span>
              <span className="text-xs font-medium text-[#4E3F73] tabular-nums">
                {stats.weekEntryCount} this week
              </span>
            </div>
          </div>

          {/* Stat 3: Teal Mist Top Context */}
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F5FBFA] via-white to-[#E4F3F2]/85 border border-[#238783]/22 p-5 flex flex-col justify-between mm-card-hover">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#1A6A67] font-medium">
              <Tag className="w-3.5 h-3.5" />
              <span>Most Frequent Context</span>
            </span>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-bold text-[#202C46] truncate">
                {stats.topTag}
              </span>
              {stats.topTagCount > 0 && (
                <span className="text-xs font-medium text-[#1A6A67] tabular-nums shrink-0">
                  {stats.topTagCount} entries
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Weekly Mood Rhythm Chart */}
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#F5F1EA] border border-[#202C46]/10 p-6 sm:p-7 flex flex-col justify-between mm-card-shadow">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2
                id="weekly-overview-heading"
                className="font-display text-lg font-semibold text-[#202C46]"
              >
                Weekly Mood Overview
              </h2>
              <p className="text-xs text-[#556175] mt-0.5">
                Daily mood balance across the last seven days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('trends')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#1A6A67] bg-[#E4F3F2] hover:bg-[#D2ECEA] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Open Trends</span>
            </button>
          </div>

          <div className="relative rounded-2xl bg-[#F8F5EF]/80 border border-[#202C46]/6 p-4 sm:p-5">
            <div className="grid grid-cols-7 gap-2 sm:gap-3.5 items-end h-44 pt-2">
              {sevenDayDays.map((day) => {
                const rounded = day.avgMood ? (Math.round(day.avgMood) as MoodLevel) : null;
                const def = rounded ? MOOD_DEFINITIONS[rounded] : null;
                const heightPct = day.avgMood ? Math.max(24, (day.avgMood / 5) * 100) : 10;
                const isToday = day.dateKey === todayKey;
                return (
                  <div
                    key={day.dateKey}
                    className="h-full flex flex-col items-center justify-end gap-2 group"
                  >
                    <span className="font-mono text-[11px] font-semibold text-[#556175] tabular-nums group-hover:text-[#202C46] transition-colors">
                      {day.avgMood ? day.avgMood.toFixed(1) : '—'}
                    </span>
                    <div
                      className={`w-full max-w-[42px] flex-1 flex items-end justify-center rounded-xl p-1.5 transition-colors ${
                        isToday
                          ? 'bg-white border border-[#238783]/35 shadow-xs'
                          : 'bg-white/75 border border-[#202C46]/6'
                      }`}
                    >
                      <div
                        className="w-full rounded-lg transition-all duration-300 group-hover:brightness-95"
                        style={{
                          height: `${heightPct}%`,
                          background: def
                            ? `linear-gradient(180deg, ${def.accentHex}, ${def.accentHex}B8)`
                            : '#DED8CB',
                          opacity: def ? 1 : 0.55,
                        }}
                        title={
                          day.avgMood
                            ? `${formatReadableDate(day.dateKey)}: ${day.avgMood.toFixed(1)}/5 (${def?.label})`
                            : `${formatReadableDate(day.dateKey)}: No entry`
                        }
                      />
                    </div>
                    <span
                      className={`text-[11px] ${
                        isToday ? 'font-bold text-[#238783]' : 'text-[#556175]'
                      }`}
                    >
                      {isToday ? 'Today' : day.shortDay}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Compact Beyond the Mood & Today's Small Win Bridge */}
      <section
        aria-label="Beyond the Mood quick highlight"
        className="grid md:grid-cols-12 gap-5"
      >
        <div className="relative overflow-hidden md:col-span-6 rounded-2xl bg-gradient-to-br from-[#FFF9F7] via-white to-[#FCEEE9]/80 border border-[#E99A85]/40 p-5 sm:p-6 mm-card-shadow flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A34A34]">
              <Award className="w-3.5 h-3.5" />
              <span>Today’s Small Win</span>
            </span>
            <span className="font-mono text-[11px] text-[#556175] tabular-nums">
              {smallWins.length} total
            </span>
          </div>

          {todaySmallWin ? (
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-[#202C46] leading-relaxed">
                {todaySmallWin.text}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('beyond')}
                className="text-xs font-semibold text-[#238783] hover:underline shrink-0"
              >
                Edit
              </button>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (quickWinInput.trim().length < 3 || isSavingWin) return;
                setWinError(null);
                setIsSavingWin(true);
                try {
                  await onSaveSmallWin(todayKey, quickWinInput.trim());
                  setQuickWinInput('');
                } catch (err) {
                  setWinError(
                    err instanceof Error
                      ? err.message
                      : 'Could not save your small win.'
                  );
                } finally {
                  setIsSavingWin(false);
                }
              }}
              className="space-y-2"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <label htmlFor="dash-small-win" className="sr-only">
                  Record one small win for today
                </label>
                <input
                  id="dash-small-win"
                  type="text"
                  maxLength={220}
                  disabled={isSavingWin}
                  value={quickWinInput}
                  onChange={(e) => {
                    setQuickWinInput(e.target.value);
                    if (winError) setWinError(null);
                  }}
                  placeholder="One small positive accomplishment today..."
                  className="flex-1 min-h-[40px] rounded-xl border border-[#202C46]/14 bg-white px-3.5 text-xs sm:text-sm text-[#202C46] placeholder:text-[#9AA3B2] focus:border-[#238783] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={quickWinInput.trim().length < 3 || isSavingWin}
                  className="min-h-[40px] px-4 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  {isSavingWin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSavingWin ? 'Saving...' : 'Save Win'}</span>
                </button>
              </div>
              {winError && (
                <p className="text-xs text-[#A34A34]" role="alert">
                  {winError}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="relative overflow-hidden md:col-span-6 rounded-2xl bg-gradient-to-br from-[#F4FBF9] via-white to-[#E4F3F2]/85 border border-[#9AD0CE]/55 p-5 sm:p-6 mm-card-shadow flex flex-col justify-between gap-3">
          <EditorialCornerMotif
            variant="teal"
            className="absolute -right-6 -bottom-6 w-32 h-32 opacity-70 pointer-events-none"
          />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A6A67]">
              <Compass className="w-3.5 h-3.5" />
              <span>Beyond the Mood</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('beyond')}
              className="text-xs font-semibold text-[#238783] hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {leadPattern ? (
            <div className="relative z-10">
              <p className="font-display text-sm sm:text-base font-semibold text-[#202C46]">
                {leadPattern.headline}
              </p>
              <p className="text-xs text-[#4A566D] mt-1 line-clamp-2 leading-relaxed">
                {leadPattern.evidence}
              </p>
            </div>
          ) : (
            <p className="relative z-10 text-xs sm:text-sm text-[#4A566D] leading-relaxed">
              Surface tag &amp; mood patterns, tailored reflection questions, weekly summaries, and your chronological emotional timeline.
            </p>
          )}
        </div>
      </section>

      {/* Recent Journal Entries */}
      <section aria-labelledby="recent-entries-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2
            id="recent-entries-heading"
            className="font-display text-lg font-semibold text-[#202C46]"
          >
            Recent Journal Entries
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="text-xs font-semibold text-[#238783] hover:underline inline-flex items-center gap-1"
          >
            <span>Open Full Journal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isLoading && entries.length === 0 ? (
          <div className="grid gap-3.5" aria-busy="true" aria-label="Loading recent entries">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#202C46]/10 bg-white/80 p-5 sm:p-6 animate-pulse flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#EFEAE0]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-36 rounded bg-[#EFEAE0]" />
                  <div className="h-4 w-56 rounded bg-[#E9E3F5]" />
                </div>
              </div>
            ))}
          </div>
        ) : recentEntries.length === 0 ? (
          <div className="rounded-3xl bg-gradient-to-br from-white via-[#FBF9F5] to-[#E9E3F5]/45 border border-[#202C46]/10 p-9 text-center mm-card-shadow">
            <EmptyStateIllustration variant="journal" className="mb-3" />
            <p className="font-display text-base font-semibold text-[#202C46]">
              No journal entries yet
            </p>
            <p className="text-sm text-[#556175] mt-1 max-w-sm mx-auto">
              Record your first check-in to start seeing recent reflections here.
            </p>
            <button
              type="button"
              onClick={() => onOpenCheckIn()}
              className="mt-4 min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] text-white text-sm font-semibold transition-colors"
            >
              Log First Entry
            </button>
          </div>
        ) : (
          <div className="grid gap-3.5">
            {recentEntries.map((entry) => {
              const moodDef = MOOD_DEFINITIONS[entry.mood];
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenEntryInJournal(entry.id)}
                  className={`group w-full text-left rounded-2xl border border-[#202C46]/10 p-5 sm:p-6 mm-card-hover flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${ENTRY_CARD_GRADIENT[entry.mood]}`}
                >
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-white shadow-xs ${moodDef.softBgClass} ${moodDef.textClass}`}
                    >
                      <MoodGlyph level={entry.mood} size={23} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#556175]">
                        <span className="font-mono tabular-nums">
                          {formatReadableDate(entry.date)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${moodDef.textClass}`}>
                          {moodDef.label} ({entry.mood}/5)
                        </span>
                        {entry.tags.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{entry.tags.join(', ')}</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-base font-semibold text-[#202C46] mt-1 truncate">
                        {entry.title}
                      </h3>
                      <p className="text-sm text-[#4A566D] mt-1 line-clamp-1 leading-relaxed">
                        {entry.content}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#238783] shrink-0 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
