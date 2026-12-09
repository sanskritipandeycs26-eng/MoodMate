import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  Compass,
  Loader2,
  PenLine,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  formatLongDate,
  formatReadableDate,
  getLocalDateKey,
  JOURNAL_TAGS,
  MOOD_DEFINITIONS,
} from '../data/demoStore';
import {
  JournalEntry,
  JournalTag,
  MoodLevel,
  PersonalizedWeeklyInsights,
  SmallWin,
} from '../types/moodmate';
import {
  discoverMoodPatterns,
  generateWeeklySelfReflection,
  getSmartReflectionPrompts,
  MoodPatternObservation,
} from '../utils/beyondInsights';
import { MoodGlyph } from '../components/MoodGlyph';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  EditorialCornerMotif,
  EmptyStateIllustration,
  InsightPatternVisual,
} from '../components/WellnessIllustrations';

interface BeyondTheMoodPageProps {
  entries: JournalEntry[];
  smallWins: SmallWin[];
  isLoading?: boolean;
  loadError?: string | null;
  onRetryLoad?: () => void;
  onSaveSmallWin: (date: string, text: string) => Promise<void>;
  onDeleteSmallWin: (id: string) => Promise<void>;
  onOpenCheckIn: (options?: { mood?: MoodLevel; prompt?: string }) => void;
  onOpenEntryInJournal: (entryId: string) => void;
  aiInsights?: PersonalizedWeeklyInsights | null;
  isLoadingAi?: boolean;
  aiError?: string | null;
  onRefreshAi?: () => void;
}

const PATTERN_TONE_CLASSES: Record<MoodPatternObservation['tone'], string> = {
  teal: 'bg-gradient-to-br from-[#F4FBF9] via-white to-[#E4F3F2]/85 border-[#9AD0CE]/60',
  lavender: 'bg-gradient-to-br from-[#FAF8FD] via-white to-[#E9E3F5]/85 border-[#C6B9E3]/60',
  coral: 'bg-gradient-to-br from-[#FFF9F7] via-white to-[#FCEEE9]/90 border-[#E99A85]/50',
  navy: 'bg-gradient-to-br from-[#F7F9FC] via-white to-[#EBEEF5]/90 border-[#B6C0D4]/65',
};

const PATTERN_LABEL_CLASSES: Record<MoodPatternObservation['tone'], string> = {
  teal: 'text-[#1A6A67]',
  lavender: 'text-[#4E3F73]',
  coral: 'text-[#A34A34]',
  navy: 'text-[#202C46]',
};

const TIMELINE_CARD_TINT: Record<MoodLevel, string> = {
  1: 'bg-gradient-to-br from-white via-[#FBFBFD] to-[#EBEEF5]/65',
  2: 'bg-gradient-to-br from-white via-[#FCFAFE] to-[#E9E3F5]/55',
  3: 'bg-gradient-to-br from-white via-[#FEFCF8] to-[#FAF1E4]/70',
  4: 'bg-gradient-to-br from-white via-[#F9FDFC] to-[#E4F3F2]/65',
  5: 'bg-gradient-to-br from-white via-[#FFFAF8] to-[#FCEEE9]/70',
};

interface TimelineDayGroup {
  date: string;
  entries: JournalEntry[];
  smallWin: SmallWin | null;
}

export const BeyondTheMoodPage: React.FC<BeyondTheMoodPageProps> = ({
  entries,
  smallWins,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  onSaveSmallWin,
  onDeleteSmallWin,
  onOpenCheckIn,
  onOpenEntryInJournal,
  aiInsights = null,
  isLoadingAi = false,
  aiError = null,
  onRefreshAi,
}) => {
  const todayKey = getLocalDateKey(0);

  // Small Wins daily recorder state
  const [winDate, setWinDate] = useState<string>(todayKey);
  const existingWinForDate = useMemo(
    () => smallWins.find((w) => w.date === winDate) ?? null,
    [smallWins, winDate]
  );
  const [winText, setWinText] = useState<string>(existingWinForDate?.text ?? '');
  const [winError, setWinError] = useState<string | null>(null);
  const [isSavingWin, setIsSavingWin] = useState(false);
  const [winToDelete, setWinToDelete] = useState<SmallWin | null>(null);
  const [isDeletingWin, setIsDeletingWin] = useState(false);

  useEffect(() => {
    setWinText(existingWinForDate?.text ?? '');
    setWinError(null);
  }, [existingWinForDate, winDate]);

  // Insights derived strictly from real user entries & small wins
  const patterns = useMemo(() => discoverMoodPatterns(entries), [entries]);
  const weeklySummary = useMemo(
    () => generateWeeklySelfReflection(entries, smallWins),
    [entries, smallWins]
  );

  // Smart Prompt Explorer state (seeded from latest entry, adjustable live)
  const latestEntry = useMemo(() => {
    if (entries.length === 0) return null;
    return [...entries].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
    )[0];
  }, [entries]);

  const [promptMood, setPromptMood] = useState<MoodLevel>(latestEntry?.mood ?? 4);
  const [promptTags, setPromptTags] = useState<JournalTag[]>(
    latestEntry?.tags.slice(0, 2) ?? ['Work']
  );

  const smartPrompts = useMemo(
    () =>
      getSmartReflectionPrompts(promptMood, promptTags).filter(
        (s) => s.id !== 'smart-untagged-context'
      ),
    [promptMood, promptTags]
  );

  // Emotional Timeline controls
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'wins'>('all');
  const [timelineOrder, setTimelineOrder] = useState<'newest' | 'oldest'>('newest');

  const timelineGroups = useMemo<TimelineDayGroup[]>(() => {
    const map = new Map<string, TimelineDayGroup>();

    for (const entry of entries) {
      const group = map.get(entry.date) ?? {
        date: entry.date,
        entries: [],
        smallWin: null,
      };
      group.entries.push(entry);
      map.set(entry.date, group);
    }

    for (const win of smallWins) {
      const group = map.get(win.date) ?? {
        date: win.date,
        entries: [],
        smallWin: null,
      };
      group.smallWin = win;
      map.set(win.date, group);
    }

    let groups = Array.from(map.values()).map((g) => ({
      ...g,
      entries: [...g.entries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }));

    if (timelineFilter === 'wins') {
      groups = groups.filter((g) => g.smallWin !== null);
    }

    groups.sort((a, b) =>
      timelineOrder === 'newest'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
    );

    return groups;
  }, [entries, smallWins, timelineFilter, timelineOrder]);

  const handleSaveWinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingWin) return;
    const trimmed = winText.trim();
    if (trimmed.length < 3) {
      setWinError('Write a short line describing one small positive step.');
      return;
    }
    setWinError(null);
    setIsSavingWin(true);
    try {
      await onSaveSmallWin(winDate, trimmed);
    } catch (err) {
      setWinError(
        err instanceof Error
          ? err.message
          : 'Could not save your small win. Please try again.'
      );
    } finally {
      setIsSavingWin(false);
    }
  };

  const togglePromptTag = (tag: JournalTag) => {
    setPromptTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const highlightEntryForWeek = useMemo(() => {
    if (!weeklySummary.highlightHeadline) return null;
    return entries.find((e) => e.title === weeklySummary.highlightHeadline) ?? null;
  }, [entries, weeklySummary.highlightHeadline]);

  return (
    <div className="space-y-8">
      {/* Editorial Intro Banner */}
      <header className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FCF9F3] via-[#E9E3F5]/65 to-[#E4F3F2]/75 border border-[#202C46]/10 p-6 sm:p-8 mm-card-shadow">
        <EditorialCornerMotif
          variant="lavender"
          className="absolute -right-8 -top-8 w-48 h-48 pointer-events-none"
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A6A67]">
              <Compass className="w-3.5 h-3.5" />
              <span>Signature Feature · Grounded Personal Insights</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] mt-1.5 tracking-tight">
              Beyond the Mood
            </h1>
            <p className="text-sm text-[#4A566D] mt-1.5 max-w-2xl leading-relaxed">
              Discover patterns in your own saved entries, capture one small daily win, and walk back through your emotional timeline.
            </p>
          </div>

          <p className="text-xs text-[#556175] shrink-0">
            Derived from your saved entries · No medical or clinical labels
          </p>
        </div>
      </header>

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

      {/* Top Row: Daily Small Wins + Weekly Self-Reflection */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* 4. Small Wins Daily Recorder */}
        <section
          aria-labelledby="small-wins-heading"
          className="relative overflow-hidden lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#FFF9F7] via-[#FDF6F2] to-[#FCEEE9]/85 border border-[#E99A85]/45 p-6 sm:p-7 mm-card-shadow flex flex-col justify-between"
        >
          <EditorialCornerMotif
            variant="coral"
            className="absolute -right-10 -bottom-10 w-44 h-44 opacity-70 pointer-events-none"
          />
          <div className="relative z-10">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A34A34]">
                  <Award className="w-3.5 h-3.5" />
                  <span>Daily Small Win</span>
                </span>
                <h2
                  id="small-wins-heading"
                  className="font-display text-xl font-bold text-[#202C46] mt-1"
                >
                  One positive step a day
                </h2>
              </div>
              <span className="font-mono text-xs font-medium text-[#556175] tabular-nums shrink-0">
                {smallWins.length} logged
              </span>
            </div>

            <p className="text-xs text-[#4A566D] leading-relaxed mb-4">
              Record one concrete thing you handled, protected, or finished on{' '}
              <span className="font-semibold text-[#202C46]">
                {winDate === todayKey ? 'today' : formatReadableDate(winDate)}
              </span>
              . One entry per day keeps the bar kind and realistic.
            </p>

            <form onSubmit={handleSaveWinSubmit} className="space-y-3" noValidate>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="small-win-date"
                  className="text-xs font-semibold text-[#556175] inline-flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#238783]" />
                  <span>Date</span>
                </label>
                <input
                  id="small-win-date"
                  type="date"
                  max={todayKey}
                  value={winDate}
                  onChange={(e) => setWinDate(e.target.value || todayKey)}
                  className="min-h-[36px] rounded-xl border border-[#202C46]/14 bg-white px-3 text-xs font-mono text-[#202C46] tabular-nums focus:border-[#238783] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="small-win-text" className="sr-only">
                  Small accomplishment for {formatLongDate(winDate)}
                </label>
                <textarea
                  id="small-win-text"
                  rows={3}
                  maxLength={220}
                  value={winText}
                  onChange={(e) => {
                    setWinText(e.target.value);
                    if (winError) setWinError(null);
                  }}
                  placeholder="e.g., Finished one tough reading block, took a phone-free walk, or went to bed on time..."
                  className="w-full rounded-2xl border border-[#202C46]/14 bg-white/95 px-4 py-3 text-sm text-[#202C46] placeholder:text-[#9AA3B2] leading-relaxed focus:bg-white focus:border-[#238783] focus:outline-none resize-none"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#556175]">
                  <span>{existingWinForDate ? 'Saved for this date' : 'Open for this date'}</span>
                  <span className="font-mono tabular-nums">{winText.length}/220</span>
                </div>
              </div>

              {winError && (
                <p role="alert" className="text-xs text-[#A34A34]">
                  {winError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {existingWinForDate ? (
                  <button
                    type="button"
                    onClick={() => setWinToDelete(existingWinForDate)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E99A85]/50 bg-white/80 hover:bg-[#FCEEE9] text-xs font-medium text-[#A34A34] inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={isSavingWin}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] active:scale-[0.98] disabled:opacity-70 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap"
                >
                  {isSavingWin ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#74CCC8] animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[#74CCC8]" />
                  )}
                  <span>
                    {isSavingWin
                      ? 'Saving...'
                      : existingWinForDate
                        ? 'Update Small Win'
                        : 'Save Small Win'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* 3. Weekly Self-Reflection */}
        <section
          aria-labelledby="weekly-self-reflection-heading"
          className="relative overflow-hidden lg:col-span-7 rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#E9E3F5]/65 border border-[#202C46]/10 p-6 sm:p-7 mm-card-shadow flex flex-col justify-between"
        >
          <EditorialCornerMotif
            variant="teal"
            className="absolute -right-8 -top-8 w-44 h-44 opacity-60 pointer-events-none"
          />

          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#238783]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Last 7 Days Summary</span>
                </span>
                <h2
                  id="weekly-self-reflection-heading"
                  className="font-display text-xl font-bold text-[#202C46] mt-0.5"
                >
                  Weekly Self-Reflection
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {weeklySummary.dominantMoodLabel && (
                  <span className="text-xs font-medium text-[#4E3F73]">
                    Most frequent mood · {weeklySummary.dominantMoodLabel}
                  </span>
                )}
                {entries.length > 0 && onRefreshAi && (
                  <button
                    type="button"
                    disabled={isLoadingAi}
                    onClick={onRefreshAi}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white border border-[#202C46]/12 hover:bg-[#F8F5EF] disabled:opacity-60 text-[11px] font-semibold text-[#202C46] inline-flex items-center gap-1.5 transition-colors"
                  >
                    {isLoadingAi ? (
                      <Loader2 className="w-3 h-3 animate-spin text-[#238783]" />
                    ) : (
                      <RefreshCw className="w-3 h-3 text-[#238783]" />
                    )}
                    <span>{isLoadingAi ? 'Reflecting...' : 'Refresh AI'}</span>
                  </button>
                )}
              </div>
            </div>

            {entries.length === 0 ? (
              <p className="text-[15px] text-[#202C46] leading-[1.72] bg-gradient-to-br from-[#F8F5EF] to-[#F3EFF8]/65 rounded-2xl border border-[#202C46]/8 p-5">
                {weeklySummary.narrative}
              </p>
            ) : isLoadingAi && !aiInsights ? (
              <div
                aria-busy="true"
                aria-label="Generating personalized weekly self-reflection"
                className="bg-gradient-to-br from-[#F8F5EF] to-[#F3EFF8]/65 rounded-2xl border border-[#202C46]/8 p-5 space-y-2.5"
              >
                <div className="h-3.5 w-full rounded bg-white animate-pulse" />
                <div className="h-3.5 w-11/12 rounded bg-white animate-pulse" />
                <div className="h-3.5 w-4/5 rounded bg-white animate-pulse" />
                <p className="text-xs text-[#556175] pt-1">
                  Generating your weekly reflection from saved mood ratings and tags...
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {aiError && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-[#FCEEE9] border border-[#E99A85]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8D3B26]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A34A34]" />
                      <span>{aiError}</span>
                    </div>
                    {onRefreshAi && (
                      <button
                        type="button"
                        onClick={onRefreshAi}
                        className="min-h-[30px] px-3 py-1 rounded-xl bg-white border border-[#E99A85]/60 font-semibold text-[#A34A34] hover:bg-[#FFF9F7]"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {aiInsights && (
                  <div className="bg-gradient-to-br from-[#F8F5EF] to-[#F3EFF8]/65 rounded-2xl border border-[#202C46]/8 p-5 space-y-2.5">
                    <p className="text-[15px] text-[#202C46] leading-[1.72]">
                      {aiInsights.weeklyReflection}
                    </p>
                    {aiInsights.gentleNextStep && (
                      <p className="text-xs text-[#3A465C] pt-2 border-t border-[#202C46]/8">
                        <span className="font-semibold text-[#238783]">Gentle next step: </span>
                        {aiInsights.gentleNextStep}
                      </p>
                    )}
                    <p className="text-[11px] text-[#556175]">
                      Generated by Gemini from mood ratings &amp; tags only · Journal text never sent
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Grounded weekly numbers */}
            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="rounded-2xl bg-[#202C46] text-white p-3.5">
                <span className="text-[11px] text-[#C6D0E1] block">Weekly Average</span>
                <span className="font-display text-xl font-bold tabular-nums mt-0.5 block">
                  {weeklySummary.weekAverage}
                  {weeklySummary.hasEntries && (
                    <span className="text-xs font-normal text-[#A5B1C7]"> / 5</span>
                  )}
                </span>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-white to-[#E4F3F2]/75 border border-[#238783]/20 p-3.5">
                <span className="text-[11px] text-[#556175] block">Check-ins</span>
                <span className="font-display text-xl font-bold text-[#202C46] tabular-nums mt-0.5 block">
                  {weeklySummary.weekEntryCount}
                </span>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-white to-[#FCEEE9]/80 border border-[#E99A85]/35 p-3.5">
                <span className="text-[11px] text-[#556175] block">Small Wins</span>
                <span className="font-display text-xl font-bold text-[#202C46] tabular-nums mt-0.5 block">
                  {weeklySummary.winsThisWeekCount}
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-5 pt-4 border-t border-[#202C46]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {weeklySummary.topTags.length > 0 ? (
              <p className="text-xs text-[#556175] tabular-nums">
                Frequent tags:{' '}
                <span className="font-medium text-[#202C46]">
                  {weeklySummary.topTags
                    .map((t) => `${t.tag} (${t.count} · avg ${t.avgMood.toFixed(1)})`)
                    .join(' · ')}
                </span>
              </p>
            ) : (
              <p className="text-xs text-[#556175]">
                Add context tags during check-ins to surface weekly context averages.
              </p>
            )}

            {highlightEntryForWeek && (
              <button
                type="button"
                onClick={() => onOpenEntryInJournal(highlightEntryForWeek.id)}
                className="text-xs font-semibold text-[#238783] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>Open week’s highlight</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>
      </div>

      {/* AI-Generated Insights */}
      <section aria-labelledby="ai-insights-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E3F73]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Reflections · Mood Ratings &amp; Tags Only</span>
            </p>
            <h2
              id="ai-insights-heading"
              className="font-display text-xl font-bold text-[#202C46] mt-0.5"
            >
              AI-Generated Insights
            </h2>
            <p className="text-xs text-[#556175] mt-0.5">
              Supportive reflections synthesized from your mood ratings and context tags — private journal text is never shared
            </p>
          </div>
          {entries.length > 0 && onRefreshAi && (
            <button
              type="button"
              disabled={isLoadingAi}
              onClick={onRefreshAi}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white border border-[#202C46]/12 hover:bg-[#F8F5EF] disabled:opacity-60 text-xs font-semibold text-[#202C46] inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
            >
              {isLoadingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#238783]" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5 text-[#238783]" />
              )}
              <span>{isLoadingAi ? 'Generating...' : 'Refresh Insights'}</span>
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="rounded-3xl bg-gradient-to-br from-white via-[#FAF8FD] to-[#E9E3F5]/45 border border-[#202C46]/10 p-8 text-center mm-card-shadow">
            <EmptyStateIllustration variant="patterns" className="mb-3" />
            <h3 className="font-display text-base font-semibold text-[#202C46]">
              Save a check-in to unlock AI insights
            </h3>
            <p className="text-sm text-[#556175] mt-1 max-w-md mx-auto">
              Once you log mood ratings and context tags, Gemini can offer gentle, non-clinical reflections tailored to your week.
            </p>
          </div>
        ) : isLoadingAi && !aiInsights ? (
          <div
            aria-busy="true"
            aria-label="Loading AI-generated insights"
            className="grid md:grid-cols-3 gap-4"
          >
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white/85 border border-[#202C46]/10 p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-24 rounded bg-[#E9E3F5]" />
                <div className="h-4 w-4/5 rounded bg-[#EFEAE0]" />
                <div className="h-3 w-full rounded bg-[#EFEAE0]" />
                <div className="h-3 w-2/3 rounded bg-[#EFEAE0]" />
              </div>
            ))}
          </div>
        ) : aiError && !aiInsights ? (
          <div
            role="alert"
            className="rounded-2xl bg-[#FCEEE9] border border-[#E99A85]/60 px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8D3B26]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A34A34]" />
              <span>{aiError}</span>
            </div>
            {onRefreshAi && (
              <button
                type="button"
                onClick={onRefreshAi}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-white border border-[#E99A85]/60 text-xs font-semibold text-[#A34A34] hover:bg-[#FFF9F7] inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
            )}
          </div>
        ) : aiInsights && aiInsights.beyondInsights.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-4">
            {aiInsights.beyondInsights.map((insight) => (
              <article
                key={insight.id}
                className={`relative overflow-hidden rounded-2xl border p-5 flex flex-col justify-between gap-4 mm-card-hover ${PATTERN_TONE_CLASSES[insight.tone]}`}
              >
                <EditorialCornerMotif
                  variant={insight.tone}
                  className="absolute -right-8 -bottom-8 w-32 h-32 opacity-50 pointer-events-none"
                />
                <div className="relative z-10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-semibold inline-flex items-center gap-1 ${PATTERN_LABEL_CLASSES[insight.tone]}`}>
                      <Sparkles className="w-3 h-3" />
                      <span>AI Reflection</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#556175] tabular-nums">
                      {aiInsights.entryCountUsed} check-ins
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-[#202C46] leading-snug">
                    {insight.title}
                  </h3>
                  <p className="text-sm text-[#4A566D] leading-relaxed">
                    {insight.observation}
                  </p>
                </div>

                {insight.reflectionPrompt && (
                  <div className="relative z-10 pt-3 border-t border-[#202C46]/8 space-y-2.5">
                    <p className="text-xs italic text-[#202C46] leading-relaxed">
                      “{insight.reflectionPrompt}”
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCheckIn({ prompt: insight.reflectionPrompt })
                      }
                      className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white/90 hover:bg-[#202C46] text-[#202C46] hover:text-white border border-[#202C46]/12 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <span>Reflect in Check-in</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {/* 1. Mood Pattern Discovery with Visual Pattern Representations */}
      <section aria-labelledby="pattern-discovery-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2
              id="pattern-discovery-heading"
              className="font-display text-xl font-bold text-[#202C46]"
            >
              Mood Pattern Discovery
            </h2>
            <p className="text-xs text-[#556175] mt-0.5">
              Recurring mood and context-tag relationships observed strictly in your saved entries ({entries.length} total)
            </p>
          </div>
        </div>

        {patterns.length === 0 ? (
          <div className="rounded-3xl bg-gradient-to-br from-white via-[#FBF9F5] to-[#E4F3F2]/50 border border-[#202C46]/10 p-9 text-center mm-card-shadow">
            <EmptyStateIllustration variant="patterns" className="mb-3" />
            <h3 className="font-display text-base font-semibold text-[#202C46]">
              Not enough entries for pattern discovery yet
            </h3>
            <p className="text-sm text-[#556175] mt-1 max-w-md mx-auto">
              Save at least two check-ins with mood ratings and context tags so MoodMate can surface real patterns from your data.
            </p>
            <button
              type="button"
              onClick={() => onOpenCheckIn()}
              className="mt-4 min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>Write a Check-in</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {patterns.map((obs) => (
              <article
                key={obs.id}
                className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 mm-card-hover ${PATTERN_TONE_CLASSES[obs.tone]}`}
              >
                <EditorialCornerMotif
                  variant={obs.tone}
                  className="absolute -right-8 -bottom-8 w-36 h-36 opacity-55 pointer-events-none"
                />

                <div className="relative z-10 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className={`font-semibold ${PATTERN_LABEL_CLASSES[obs.tone]}`}>
                        {obs.category}
                      </span>
                      <span aria-hidden="true" className="text-[#556175]">·</span>
                      <span className="font-mono text-[11px] text-[#556175] tabular-nums">
                        {obs.sampleSize} {obs.sampleSize === 1 ? 'entry' : 'entries'}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#202C46] mt-2 leading-snug">
                      {obs.headline}
                    </h3>
                  </div>

                  {/* Visual pattern representation */}
                  <InsightPatternVisual category={obs.category} tone={obs.tone} />
                </div>

                <p className="relative z-10 text-sm text-[#4A566D] mt-2.5 leading-relaxed">
                  {obs.evidence}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 2. Smart Reflection Prompts Explorer */}
      <section
        aria-labelledby="smart-prompts-heading"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#E9E3F5]/80 via-[#F8F5EF] to-[#E4F3F2]/75 border border-[#75649D]/20 p-6 sm:p-7 mm-card-shadow space-y-5"
      >
        <EditorialCornerMotif
          variant="lavender"
          className="absolute -right-10 -top-10 w-48 h-48 opacity-65 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E3F73]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Adaptive Reflection</span>
            </span>
            <h2
              id="smart-prompts-heading"
              className="font-display text-xl font-bold text-[#202C46] mt-0.5"
            >
              Smart Reflection Prompts
            </h2>
            <p className="text-xs text-[#4A566D] mt-0.5">
              Select a mood state and context tags to generate grounded questions you can answer directly in Check-in.
            </p>
          </div>
        </div>

        {/* Mood + Tag Interactive Context Picker */}
        <div className="relative z-10 grid md:grid-cols-12 gap-4 pt-1">
          <div className="md:col-span-5 space-y-2">
            <span className="block text-xs font-semibold text-[#556175]">
              Mood Context
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
                const def = MOOD_DEFINITIONS[lvl];
                const active = promptMood === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPromptMood(lvl)}
                    aria-pressed={active}
                    className={`min-h-[60px] rounded-xl border p-1.5 flex flex-col items-center justify-center gap-1 transition-all duration-150 ${
                      active
                        ? `${def.softBgClass} ${def.borderClass} ${def.textClass} ring-2 ring-[#202C46]/15 shadow-xs -translate-y-0.5`
                        : 'bg-white/85 border-[#202C46]/10 text-[#556175] hover:bg-white hover:text-[#202C46]'
                    }`}
                  >
                    <MoodGlyph level={lvl} size={19} />
                    <span className="text-[10px] font-semibold leading-none">
                      {def.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-7 space-y-2">
            <span className="block text-xs font-semibold text-[#556175]">
              Context Tags ({promptTags.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {JOURNAL_TAGS.map((tag) => {
                const selected = promptTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => togglePromptTag(tag)}
                    aria-pressed={selected}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      selected
                        ? 'bg-[#202C46] border-[#202C46] text-white shadow-xs'
                        : 'bg-white/85 border-[#202C46]/12 text-[#3A465C] hover:bg-white hover:border-[#238783]/45'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3 text-[#74CCC8]" />}
                    <span>{tag}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Prompt Cards */}
        <div className="relative z-10 grid md:grid-cols-2 gap-3 pt-1">
          {smartPrompts.slice(0, 4).map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-white/95 border border-[#202C46]/10 p-4 sm:p-5 flex flex-col justify-between gap-4 mm-card-hover"
            >
              <div>
                <p className="text-[11px] font-semibold text-[#238783]">
                  {item.contextReason}
                </p>
                <p className="font-display text-[15px] font-semibold text-[#202C46] mt-1.5 leading-snug">
                  “{item.question}”
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenCheckIn({ mood: promptMood, prompt: item.question })
                }
                className="self-start min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#F8F5EF] hover:bg-[#202C46] text-[#202C46] hover:text-white border border-[#202C46]/12 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Reflect in Check-in</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Emotional Timeline */}
      <section aria-labelledby="emotional-timeline-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2
              id="emotional-timeline-heading"
              className="font-display text-xl font-bold text-[#202C46]"
            >
              Emotional Timeline
            </h2>
            <p className="text-xs text-[#556175] mt-0.5">
              Your moods, journal reflections, and daily small wins arranged chronologically
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Timeline filter"
              className="inline-flex rounded-xl bg-white border border-[#202C46]/12 p-1"
            >
              <button
                type="button"
                onClick={() => setTimelineFilter('all')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  timelineFilter === 'all'
                    ? 'bg-[#202C46] text-white'
                    : 'text-[#556175] hover:text-[#202C46]'
                }`}
              >
                All Days
              </button>
              <button
                type="button"
                onClick={() => setTimelineFilter('wins')}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors ${
                  timelineFilter === 'wins'
                    ? 'bg-[#202C46] text-white'
                    : 'text-[#556175] hover:text-[#202C46]'
                }`}
              >
                With Small Wins
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setTimelineOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
              }
              className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#202C46]/12 text-xs font-medium text-[#202C46] hover:bg-[#F8F5EF] transition-colors"
            >
              {timelineOrder === 'newest' ? 'Newest first' : 'Oldest first'}
            </button>
          </div>
        </div>

        {isLoading && entries.length === 0 ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading emotional timeline">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white/80 border border-[#202C46]/10 p-6 animate-pulse space-y-3"
              >
                <div className="h-3.5 w-32 rounded bg-[#EFEAE0]" />
                <div className="h-4 w-64 rounded bg-[#E9E3F5]" />
                <div className="h-3.5 w-full rounded bg-[#EFEAE0]" />
              </div>
            ))}
          </div>
        ) : timelineGroups.length === 0 ? (
          <div className="rounded-3xl bg-gradient-to-br from-white via-[#FBF9F5] to-[#E9E3F5]/45 border border-[#202C46]/10 p-10 text-center mm-card-shadow">
            <EmptyStateIllustration variant="timeline" className="mb-3" />
            <p className="font-display text-base font-semibold text-[#202C46]">
              {timelineFilter === 'wins'
                ? 'No days with small wins match this view yet'
                : 'Your emotional timeline is empty'}
            </p>
            <p className="text-sm text-[#556175] mt-1 max-w-md mx-auto">
              {timelineFilter === 'wins'
                ? 'Log a small win above or switch back to All Days.'
                : 'Save a mood check-in or a daily small win to begin building your timeline.'}
            </p>
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-9 space-y-6 before:content-[''] before:absolute before:left-[11px] sm:before:left-[15px] before:top-4 before:bottom-4 before:w-[2px] before:rounded-full before:bg-gradient-to-b before:from-[#238783]/45 before:via-[#75649D]/35 before:to-[#E99A85]/45">
            {timelineGroups.map((group) => {
              const primaryEntry = group.entries[0] ?? null;
              const moodDef = primaryEntry
                ? MOOD_DEFINITIONS[primaryEntry.mood]
                : null;
              const cardSurface = primaryEntry
                ? TIMELINE_CARD_TINT[primaryEntry.mood]
                : 'bg-gradient-to-br from-white to-[#FCEEE9]/45';

              return (
                <div key={group.date} className="relative">
                  {/* Timeline Node Marker */}
                  <div
                    className={`absolute -left-6 sm:-left-9 top-4 w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 border-[#F8F5EF] flex items-center justify-center shadow-xs ${
                      moodDef
                        ? `${moodDef.softBgClass} ${moodDef.textClass}`
                        : 'bg-[#FCEEE9] text-[#A34A34]'
                    }`}
                  >
                    {primaryEntry ? (
                      <MoodGlyph level={primaryEntry.mood} size={15} />
                    ) : (
                      <Award className="w-3.5 h-3.5" />
                    )}
                  </div>

                  {/* Day Card */}
                  <div
                    className={`rounded-2xl border border-[#202C46]/10 p-5 sm:p-6 mm-card-shadow space-y-4 ${cardSurface}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#202C46]/8">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#556175]">
                        <span className="font-mono font-semibold text-[#202C46] tabular-nums">
                          {formatReadableDate(group.date)}
                        </span>
                        {group.date === todayKey && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#238783]">Today</span>
                          </>
                        )}
                        {moodDef && primaryEntry && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={`font-semibold ${moodDef.textClass}`}>
                              {moodDef.label} ({primaryEntry.mood}/5)
                            </span>
                          </>
                        )}
                      </div>

                      {group.entries.length === 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenCheckIn()}
                          className="text-xs font-semibold text-[#238783] hover:underline"
                        >
                          Add mood check-in
                        </button>
                      )}
                    </div>

                    {/* Entries on this date */}
                    {group.entries.map((entry) => {
                      const entryMood = MOOD_DEFINITIONS[entry.mood];
                      return (
                        <div key={entry.id} className="space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-base sm:text-lg font-semibold text-[#202C46]">
                                {entry.title}
                              </h3>
                              <p className="text-xs text-[#556175] mt-0.5">
                                {entryMood.label} ({entry.mood}/5)
                                {entry.tags.length > 0 && ` · ${entry.tags.join(', ')}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenEntryInJournal(entry.id)}
                              className="min-h-[34px] px-3 py-1 rounded-xl bg-white border border-[#202C46]/12 hover:bg-[#F8F5EF] text-xs font-medium text-[#202C46] inline-flex items-center gap-1.5 transition-colors shrink-0"
                            >
                              <Pencil className="w-3 h-3 text-[#238783]" />
                              <span>View in Journal</span>
                            </button>
                          </div>

                          {entry.promptUsed && (
                            <p className="text-xs italic text-[#4E3F73]">
                              Prompt: “{entry.promptUsed}”
                            </p>
                          )}

                          <p className="text-sm text-[#3A465C] leading-relaxed whitespace-pre-line">
                            {entry.content}
                          </p>
                        </div>
                      );
                    })}

                    {/* Daily Small Win on this date */}
                    {group.smallWin && (
                      <div className="rounded-xl bg-[#FCEEE9]/80 border border-[#E99A85]/45 px-4 py-3 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Award className="w-4 h-4 text-[#A34A34] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-[#A34A34]">
                              Small Win
                            </p>
                            <p className="text-sm text-[#202C46] mt-0.5 leading-relaxed">
                              {group.smallWin.text}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setWinDate(group.smallWin!.date);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="text-xs font-semibold text-[#202C46] hover:underline shrink-0"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(winToDelete)}
        title="Remove this small win?"
        description={
          winToDelete
            ? `This will remove your recorded accomplishment for ${formatReadableDate(
                winToDelete.date
              )}.`
            : ''
        }
        confirmLabel={isDeletingWin ? 'Removing...' : 'Remove Small Win'}
        destructive
        onCancel={() => {
          if (!isDeletingWin) setWinToDelete(null);
        }}
        onConfirm={async () => {
          if (!winToDelete || isDeletingWin) return;
          setIsDeletingWin(true);
          try {
            await onDeleteSmallWin(winToDelete.id);
            setWinToDelete(null);
          } catch (err) {
            setWinError(
              err instanceof Error
                ? err.message
                : 'Could not remove small win. Please try again.'
            );
            setWinToDelete(null);
          } finally {
            setIsDeletingWin(false);
          }
        }}
      />
    </div>
  );
};
