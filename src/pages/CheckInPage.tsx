import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatLongDate,
  getLocalDateKey,
  JOURNAL_TAGS,
  MOOD_DEFINITIONS,
  REFLECTION_PROMPTS,
} from '../data/demoStore';
import { JournalEntry, JournalTag, MoodLevel } from '../types/moodmate';
import { MoodSelectionCards } from '../components/MoodSelectionCards';
import { EditorialCornerMotif } from '../components/WellnessIllustrations';
import { getSmartReflectionPrompts } from '../utils/beyondInsights';

interface CheckInPageProps {
  existingTodayEntry: JournalEntry | null;
  existingTodaySmallWin?: string;
  initialMood?: MoodLevel;
  initialPrompt?: string;
  onSaveEntry: (payload: {
    id?: string;
    date: string;
    mood: MoodLevel;
    tags: JournalTag[];
    title: string;
    content: string;
    promptUsed?: string;
    smallWin?: string;
  }) => Promise<void>;
  onCancel?: () => void;
}

export const CheckInPage: React.FC<CheckInPageProps> = ({
  existingTodayEntry,
  existingTodaySmallWin = '',
  initialMood,
  initialPrompt,
  onSaveEntry,
  onCancel,
}) => {
  const todayKey = getLocalDateKey(0);

  const [date, setDate] = useState<string>(todayKey);
  const [mood, setMood] = useState<MoodLevel | null>(
    initialMood ?? existingTodayEntry?.mood ?? 4
  );
  const [tags, setTags] = useState<JournalTag[]>(existingTodayEntry?.tags ?? []);
  const [title, setTitle] = useState<string>(existingTodayEntry?.title ?? '');
  const [content, setContent] = useState<string>(existingTodayEntry?.content ?? '');
  const [smallWin, setSmallWin] = useState<string>(
    existingTodayEntry?.smallWin ?? existingTodaySmallWin
  );
  const [activePrompt, setActivePrompt] = useState<string>(
    initialPrompt ?? existingTodayEntry?.promptUsed ?? ''
  );
  const [promptCursor, setPromptCursor] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const hydratedEntryIdRef = useRef<string | null>(existingTodayEntry?.id ?? null);

  useEffect(() => {
    if (existingTodayEntry && hydratedEntryIdRef.current !== existingTodayEntry.id) {
      hydratedEntryIdRef.current = existingTodayEntry.id;
      if (!initialMood) setMood(existingTodayEntry.mood);
      setTags(existingTodayEntry.tags);
      setTitle(existingTodayEntry.title);
      setContent(existingTodayEntry.content);
      setSmallWin(existingTodayEntry.smallWin || existingTodaySmallWin);
      if (!initialPrompt && existingTodayEntry.promptUsed) {
        setActivePrompt(existingTodayEntry.promptUsed);
      }
    }
  }, [existingTodayEntry, existingTodaySmallWin, initialMood, initialPrompt]);

  useEffect(() => {
    if (initialMood) {
      setMood(initialMood);
    }
    if (initialPrompt) {
      setActivePrompt(initialPrompt);
    }
  }, [initialMood, initialPrompt]);

  const isEditingExistingToday = Boolean(existingTodayEntry && date === todayKey);

  const toggleTag = (tag: JournalTag) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleCyclePrompt = () => {
    const nextIdx = (promptCursor + 1) % REFLECTION_PROMPTS.length;
    setPromptCursor(nextIdx);
    setActivePrompt(REFLECTION_PROMPTS[nextIdx]);
  };

  const handleReset = () => {
    setMood(null);
    setTags([]);
    setTitle('');
    setContent('');
    setSmallWin('');
    setActivePrompt('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mood) {
      setError('Please select a mood level from 1 to 5 before saving.');
      return;
    }
    if (!title.trim() && !content.trim()) {
      setError('Add a short headline or a few lines in the journal editor.');
      return;
    }
    setError(null);
    setIsSaving(true);

    const resolvedTitle =
      title.trim() || `${MOOD_DEFINITIONS[mood].label} check-in`;

    try {
      await onSaveEntry({
        id: isEditingExistingToday ? existingTodayEntry?.id : undefined,
        date,
        mood,
        tags,
        title: resolvedTitle,
        content:
          content.trim() ||
          `Logged a ${MOOD_DEFINITIONS[mood].label.toLowerCase()} mood check-in.`,
        promptUsed: activePrompt.trim() || undefined,
        smallWin: smallWin.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save your check-in. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const smartPrompts = useMemo(
    () => getSmartReflectionPrompts(mood, tags).filter((s) => s.id !== 'smart-untagged-context'),
    [mood, tags]
  );

  const wordCount = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  return (
    <div className="max-w-3xl space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#202C46]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#238783]">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              {formatLongDate(date)}
              {isEditingExistingToday ? ' · Editing today’s entry' : ''}
            </span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] mt-1 tracking-tight">
            Today Check-in
          </h1>
          <p className="text-sm text-[#556175] mt-1">
            A quiet space to name your mood, note what influenced it, and reflect freely.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="checkin-date" className="sr-only">
            Check-in date
          </label>
          <input
            id="checkin-date"
            type="date"
            max={todayKey}
            value={date}
            onChange={(e) => setDate(e.target.value || todayKey)}
            className="min-h-[40px] rounded-xl border border-[#202C46]/15 bg-white px-3.5 text-xs font-mono text-[#202C46] tabular-nums focus:border-[#238783] focus:outline-none"
          />
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {/* Step 1: Five Distinctive Mood Cards */}
        <section aria-labelledby="mood-picker-label">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2
              id="mood-picker-label"
              className="font-display text-base font-semibold text-[#202C46]"
            >
              1. How does today feel?
            </h2>
            {mood && (
              <span className={`text-xs font-semibold ${MOOD_DEFINITIONS[mood].textClass}`}>
                {mood}/5 · {MOOD_DEFINITIONS[mood].label}
              </span>
            )}
          </div>

          <MoodSelectionCards
            selectedMood={mood}
            onSelect={(lvl) => {
              setMood(lvl);
              setError(null);
            }}
          />
          {mood && (
            <p className="text-xs text-[#556175] mt-3">
              {MOOD_DEFINITIONS[mood].description}
            </p>
          )}
        </section>

        {/* Step 2: Selectable Tag Chips */}
        <section aria-labelledby="tags-picker-label">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2
              id="tags-picker-label"
              className="font-display text-base font-semibold text-[#202C46]"
            >
              2. What shaped your day?
            </h2>
            <span className="text-xs text-[#556175] tabular-nums">
              {tags.length} selected
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {JOURNAL_TAGS.map((tag) => {
              const selected = tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={selected}
                  className={`min-h-[42px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center gap-2 transition-all duration-150 whitespace-nowrap ${
                    selected
                      ? 'bg-[#202C46] border-[#202C46] text-white shadow-sm shadow-[#202C46]/15'
                      : 'bg-white border-[#202C46]/12 text-[#3A465C] hover:border-[#238783]/45 hover:bg-[#E4F3F2]/35 hover:text-[#202C46]'
                  }`}
                >
                  {selected && <Check className="w-3.5 h-3.5 text-[#74CCC8]" />}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 3: Calm, Distraction-Free Editorial Writing Canvas */}
        <section aria-labelledby="journal-editor-label" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="journal-editor-label"
              className="font-display text-base font-semibold text-[#202C46]"
            >
              3. Journal Page
            </h2>
            <button
              type="button"
              onClick={handleCyclePrompt}
              className="min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[#4E3F73] bg-[#E9E3F5] hover:bg-[#DFD6F0] inline-flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{activePrompt ? 'Another Prompt' : 'Use a Prompt'}</span>
            </button>
          </div>

          {activePrompt && (
            <div className="rounded-2xl bg-gradient-to-r from-[#E9E3F5]/80 to-[#F8F5EF] border border-[#75649D]/20 px-5 py-3.5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold text-[#4E3F73]">
                  Guided Reflection Prompt
                </p>
                <p className="text-sm text-[#202C46] mt-0.5 leading-relaxed">
                  {activePrompt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePrompt('')}
                aria-label="Clear prompt"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#4E3F73] hover:bg-white/60 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Smart Reflection Prompts tailored to selected mood & tags */}
          {smartPrompts.length > 0 && (
            <div className="rounded-2xl bg-[#EFEAE0]/70 border border-[#202C46]/10 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#202C46]">
                  <Sparkles className="w-3.5 h-3.5 text-[#238783]" />
                  <span>Smart Reflection Prompts</span>
                </span>
                <span className="text-[11px] text-[#556175]">
                  {tags.length > 0
                    ? 'Matched to your mood and selected tags'
                    : 'Select context tags above to tailor further'}
                </span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {smartPrompts.slice(0, 4).map((item) => {
                  const isApplied = activePrompt === item.question;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivePrompt(item.question)}
                      aria-pressed={isApplied}
                      className={`text-left rounded-xl border px-3.5 py-2.5 transition-all duration-150 ${
                        isApplied
                          ? 'bg-white border-[#238783] ring-1 ring-[#238783]/25 shadow-xs'
                          : 'bg-white/75 border-[#202C46]/10 hover:bg-white hover:border-[#202C46]/25'
                      }`}
                    >
                      <span className="block text-[11px] font-semibold text-[#238783]">
                        {item.contextReason}
                      </span>
                      <span className="block text-xs text-[#202C46] mt-1 leading-relaxed">
                        {item.question}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Paper-like Distraction-Free Writing Sheet */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white via-[#FFFEFC] to-[#F9F6EE] border border-[#202C46]/10 p-6 sm:p-8 mm-card-shadow">
            <EditorialCornerMotif
              variant="lavender"
              className="absolute -right-8 -top-8 w-36 h-36 opacity-50 pointer-events-none"
            />
            <div className="relative z-10 border-b border-[#202C46]/10 pb-4">
              <label htmlFor="entry-title" className="sr-only">
                Entry Title (optional)
              </label>
              <input
                id="entry-title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Give today a quiet headline (optional)..."
                className="w-full bg-transparent font-display text-lg sm:text-xl font-semibold text-[#202C46] placeholder:text-[#9AA3B2] focus:outline-none"
              />
            </div>

            <div className="relative z-10 pt-4">
              <label htmlFor="entry-content" className="sr-only">
                Thoughts &amp; Reflections
              </label>
              <textarea
                id="entry-content"
                rows={8}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Write candidly about what felt draining, steady, or restorative today..."
                className="w-full bg-transparent text-[15.5px] text-[#202C46] leading-[1.75] placeholder:text-[#9AA3B2] focus:outline-none resize-y min-h-[200px]"
              />
            </div>

            <div className="relative z-10 pt-4 border-t border-[#202C46]/8 flex items-center justify-between text-xs text-[#556175]">
              <span>Saved privately to your MoodMate journal</span>
              <span className="font-mono tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>
          </div>

          {/* Optional Small Win Field */}
          <div className="rounded-2xl bg-gradient-to-br from-[#FFF9F7] via-white to-[#FCEEE9]/75 border border-[#E99A85]/45 p-5">
            <label
              htmlFor="entry-small-win"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A34A34] mb-2"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Small Win (optional)</span>
            </label>
            <input
              id="entry-small-win"
              type="text"
              maxLength={220}
              disabled={isSaving}
              value={smallWin}
              onChange={(e) => setSmallWin(e.target.value)}
              placeholder="One small positive step or accomplishment from today..."
              className="w-full min-h-[42px] rounded-xl border border-[#202C46]/12 bg-white px-3.5 text-sm text-[#202C46] placeholder:text-[#9AA3B2] focus:border-[#238783] focus:outline-none disabled:opacity-60"
            />
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FCEEE9] border border-[#E99A85]/50 px-4 py-3 text-sm text-[#A34A34]"
          >
            {error}
          </div>
        )}

        {/* Clear Save & Cancel Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2.5">
            {onCancel && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onCancel}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#202C46]/15 hover:bg-white text-sm font-medium text-[#202C46] disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={handleReset}
              className="min-h-[44px] px-4 py-2 rounded-xl hover:bg-[#EFEAE0] text-sm font-medium text-[#556175] hover:text-[#202C46] inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm shadow-[#238783]/20 whitespace-nowrap disabled:opacity-75"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {isSaving
                ? 'Saving...'
                : isEditingExistingToday
                  ? 'Update Today Check-in'
                  : 'Save Check-in'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
