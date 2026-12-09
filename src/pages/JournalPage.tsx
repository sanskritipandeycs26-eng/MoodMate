import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Search,
  Pencil,
  Trash2,
  X,
  PenLine,
  Check,
  SlidersHorizontal,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  formatReadableDate,
  JOURNAL_TAGS,
  MOOD_DEFINITIONS,
} from '../data/demoStore';
import { JournalEntry, JournalTag, MoodLevel } from '../types/moodmate';
import { MoodGlyph } from '../components/MoodGlyph';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  EditorialCornerMotif,
  EmptyStateIllustration,
} from '../components/WellnessIllustrations';

const ENTRY_CARD_SURFACES: Record<MoodLevel, string> = {
  1: 'bg-gradient-to-br from-white via-[#FBFBFD] to-[#EBEEF5]/70',
  2: 'bg-gradient-to-br from-white via-[#FCFAFE] to-[#E9E3F5]/65',
  3: 'bg-gradient-to-br from-white via-[#FEFCF8] to-[#FAF1E4]/75',
  4: 'bg-gradient-to-br from-white via-[#F9FDFC] to-[#E4F3F2]/70',
  5: 'bg-gradient-to-br from-white via-[#FFFAF8] to-[#FCEEE9]/75',
};

const MOTIF_VARIANT_MAP: Record<MoodLevel, 'navy' | 'lavender' | 'coral' | 'teal'> = {
  1: 'navy',
  2: 'lavender',
  3: 'coral',
  4: 'teal',
  5: 'coral',
};

interface JournalPageProps {
  entries: JournalEntry[];
  isLoading?: boolean;
  loadError?: string | null;
  onRetryLoad?: () => void;
  highlightedEntryId: string | null;
  onClearHighlight: () => void;
  onUpdateEntry: (entry: JournalEntry) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
  onCreateNew: () => void;
}

export const JournalPage: React.FC<JournalPageProps> = ({
  entries,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  highlightedEntryId,
  onClearHighlight,
  onUpdateEntry,
  onDeleteEntry,
  onCreateNew,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodLevel | 'all'>('all');
  const [tagFilter, setTagFilter] = useState<JournalTag | 'all'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editSmallWin, setEditSmallWin] = useState('');
  const [editMood, setEditMood] = useState<MoodLevel>(4);
  const [editTags, setEditTags] = useState<JournalTag[]>([]);
  const [editDate, setEditDate] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedEntryId) return;
    const found = entries.find((e) => e.id === highlightedEntryId);
    if (found) {
      openEditor(found);
      onClearHighlight();
    }
  }, [highlightedEntryId, entries, onClearHighlight]);

  const openEditor = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setEditTitle(entry.title);
    setEditContent(entry.content);
    setEditSmallWin(entry.smallWin ?? '');
    setEditMood(entry.mood);
    setEditTags(entry.tags);
    setEditDate(entry.date);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    if (!editTitle.trim() && !editContent.trim()) {
      setEditError('Please include a title or journal note before saving.');
      return;
    }
    setEditError(null);
    setIsSavingEdit(true);

    try {
      await onUpdateEntry({
        ...editingEntry,
        date: editDate || editingEntry.date,
        mood: editMood,
        tags: editTags,
        title: editTitle.trim() || `${MOOD_DEFINITIONS[editMood].label} check-in`,
        content: editContent.trim(),
        smallWin: editSmallWin.trim(),
        updatedAt: new Date().toISOString(),
      });
      setEditingEntry(null);
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : 'Could not save changes. Please try again.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const toggleEditTag = (tag: JournalTag) => {
    setEditTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries
      .filter((entry) => {
        if (moodFilter !== 'all' && entry.mood !== moodFilter) return false;
        if (tagFilter !== 'all' && !entry.tags.includes(tagFilter)) return false;
        if (q) {
          const haystack = `${entry.title} ${entry.content} ${entry.tags.join(' ')} ${entry.promptUsed ?? ''} ${entry.smallWin ?? ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        return sortOrder === 'newest' ? -cmp : cmp;
      });
  }, [entries, searchQuery, moodFilter, tagFilter, sortOrder]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || moodFilter !== 'all' || tagFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setMoodFilter('all');
    setTagFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-6 border-b border-[#202C46]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#238783]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Personal Reflection Archive</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] mt-1 tracking-tight">
            Journal Timeline
          </h1>
          <p className="text-sm text-[#556175] mt-1 tabular-nums">
            {entries.length} {entries.length === 1 ? 'saved entry' : 'saved entries'} · Search, filter, edit, or remove any entry
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-sm shadow-[#238783]/20 whitespace-nowrap shrink-0"
        >
          <PenLine className="w-4 h-4" />
          <span>New Check-in</span>
        </button>
      </div>

      {/* Search & Filter Controls */}
      <section
        aria-label="Search and filter journal entries"
        className="rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#F5F1EA] border border-[#202C46]/10 p-5 space-y-4 mm-card-shadow"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#556175] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, headlines, or tags..."
              aria-label="Search journal entries"
              className="w-full min-h-[44px] rounded-xl border border-[#202C46]/12 bg-[#F8F5EF] pl-10 pr-4 text-sm text-[#202C46] placeholder:text-[#8691A3] focus:bg-white focus:border-[#238783] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#556175] hidden sm:block" />
            <select
              aria-label="Sort entries"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(e.target.value as 'newest' | 'oldest')
              }
              className="min-h-[44px] rounded-xl border border-[#202C46]/12 bg-[#F8F5EF] px-3.5 text-sm font-medium text-[#202C46] focus:border-[#238783] focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>

        {/* Mood & Tag Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#202C46]/8">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-[#556175] mr-1.5">Mood:</span>
            <button
              type="button"
              onClick={() => setMoodFilter('all')}
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                moodFilter === 'all'
                  ? 'bg-[#202C46] text-white'
                  : 'bg-[#F8F5EF] text-[#556175] hover:text-[#202C46]'
              }`}
            >
              All
            </button>
            {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setMoodFilter(lvl)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  moodFilter === lvl
                    ? 'bg-[#202C46] text-white'
                    : 'bg-[#F8F5EF] text-[#556175] hover:text-[#202C46]'
                }`}
              >
                {lvl} · {MOOD_DEFINITIONS[lvl].shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tag-filter" className="text-xs font-medium text-[#556175]">
              Tag:
            </label>
            <select
              id="tag-filter"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value as JournalTag | 'all')}
              className="min-h-[36px] rounded-lg border border-[#202C46]/12 bg-[#F8F5EF] px-3 text-xs font-medium text-[#202C46] focus:border-[#238783] focus:outline-none"
            >
              <option value="all">All Tags</option>
              {JOURNAL_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#238783] hover:bg-[#E4F3F2] transition-colors whitespace-nowrap"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {(loadError || actionError) && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FCEEE9] border border-[#E99A85]/60 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8D3B26]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#A34A34]" />
            <span>{loadError || actionError}</span>
          </div>
          {loadError && onRetryLoad && (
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

      {/* Timeline List */}
      {isLoading && entries.length === 0 ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading journal entries">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-3xl bg-white/80 border border-[#202C46]/10 p-6 sm:p-7 animate-pulse space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EFEAE0]" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-40 rounded bg-[#EFEAE0]" />
                  <div className="h-4 w-64 rounded bg-[#E9E3F5]" />
                </div>
              </div>
              <div className="h-3.5 w-full rounded bg-[#EFEAE0]" />
              <div className="h-3.5 w-4/5 rounded bg-[#EFEAE0]" />
            </div>
          ))}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-3xl bg-gradient-to-br from-white via-[#FBF9F5] to-[#E9E3F5]/45 border border-[#202C46]/10 p-10 text-center mm-card-shadow">
          <EmptyStateIllustration
            variant={entries.length === 0 ? 'journal' : 'filter'}
            className="mb-3"
          />
          <p className="font-display text-lg font-semibold text-[#202C46]">
            {entries.length === 0
              ? 'Your journal timeline is empty'
              : 'No entries match these filters'}
          </p>
          <p className="text-sm text-[#556175] mt-1.5 max-w-md mx-auto">
            {entries.length === 0
              ? 'Start recording daily check-ins to build a private archive of your thoughts and moods.'
              : 'Try broadening your search keywords, switching mood level, or clearing active tag filters.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[42px] px-5 py-2 rounded-xl border border-[#202C46]/18 bg-white text-sm font-semibold text-[#202C46] hover:bg-[#F8F5EF]"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNew}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] text-white text-sm font-semibold hover:bg-[#1A6A67]"
              >
                Write First Entry
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry) => {
            const moodDef = MOOD_DEFINITIONS[entry.mood];
            return (
              <article
                key={entry.id}
                className={`relative overflow-hidden rounded-3xl border border-[#202C46]/10 p-5 sm:p-7 mm-card-hover ${ENTRY_CARD_SURFACES[entry.mood]}`}
              >
                <EditorialCornerMotif
                  variant={MOTIF_VARIANT_MAP[entry.mood]}
                  className="absolute -right-10 -bottom-10 w-40 h-40 opacity-45 pointer-events-none"
                />

                <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-white shadow-xs ${moodDef.softBgClass} ${moodDef.textClass}`}
                    >
                      <MoodGlyph level={entry.mood} size={23} />
                    </div>
                    <div className="min-w-0">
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
                            <span>{entry.tags.join(' / ')}</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-[#202C46] mt-1">
                        {entry.title}
                      </h2>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => openEditor(entry)}
                      aria-label={`Edit entry ${entry.title}`}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/90 border border-[#202C46]/12 text-xs font-medium text-[#202C46] hover:bg-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#238783]" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setPendingDeleteId(entry.id);
                      }}
                      aria-label={`Delete entry ${entry.title}`}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/90 border border-[#202C46]/12 text-xs font-medium text-[#A34A34] hover:bg-[#FCEEE9] hover:border-[#E99A85]/50 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                {entry.promptUsed && (
                  <p className="relative z-10 mt-3.5 text-xs text-[#4E3F73] italic">
                    Prompt: “{entry.promptUsed}”
                  </p>
                )}

                <p className="relative z-10 mt-3 text-[15px] text-[#3A465C] leading-[1.7] whitespace-pre-line">
                  {entry.content}
                </p>

                {entry.smallWin && (
                  <div className="relative z-10 mt-4 rounded-xl bg-white/80 border border-[#E99A85]/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-[#202C46]">
                    <Award className="w-3.5 h-3.5 text-[#A34A34] shrink-0 mt-0.5" />
                    <span>
                      <strong className="font-semibold text-[#A34A34]">Small Win:</strong>{' '}
                      {entry.smallWin}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editingEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setEditingEntry(null)}
            className="fixed inset-0 bg-[#202C46]/40 backdrop-blur-[2px]"
          />
          <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-[#202C46]/12 shadow-2xl p-6 sm:p-7">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#202C46]/10">
              <h2
                id="edit-modal-title"
                className="font-display text-lg font-bold text-[#202C46]"
              >
                Edit Journal Entry
              </h2>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                aria-label="Close edit dialog"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#556175] hover:bg-[#F8F5EF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="edit-date"
                    className="block text-xs font-semibold text-[#556175] mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="edit-date"
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[#202C46]/14 bg-[#F8F5EF] px-3 text-sm font-mono text-[#202C46]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-semibold text-[#556175] mb-1.5">
                    Mood Level
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
                      const def = MOOD_DEFINITIONS[lvl];
                      const active = editMood === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setEditMood(lvl)}
                          aria-label={`Mood ${lvl}: ${def.label}`}
                          aria-pressed={active}
                          className={`min-h-[42px] rounded-xl border flex items-center justify-center transition-all ${
                            active
                              ? `${def.softBgClass} ${def.borderClass} ${def.textClass} ring-2 ring-[#202C46]/12`
                              : 'bg-[#F8F5EF] border-[#202C46]/12 text-[#556175]'
                          }`}
                        >
                          <MoodGlyph level={lvl} size={18} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#556175] mb-1.5">
                  Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {JOURNAL_TAGS.map((tag) => {
                    const selected = editTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleEditTag(tag)}
                        aria-pressed={selected}
                        className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                          selected
                            ? 'bg-[#202C46] border-[#202C46] text-white'
                            : 'bg-[#F8F5EF] border-[#202C46]/12 text-[#3A465C]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#74CCC8]" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="edit-title"
                  className="block text-xs font-semibold text-[#556175] mb-1.5"
                >
                  Headline
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#202C46]/14 bg-[#F8F5EF] px-3.5 text-sm font-medium text-[#202C46] focus:bg-white focus:border-[#238783] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-content"
                  className="block text-xs font-semibold text-[#556175] mb-1.5"
                >
                  Journal Reflection
                </label>
                <textarea
                  id="edit-content"
                  rows={5}
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full rounded-xl border border-[#202C46]/14 bg-[#F8F5EF] p-3.5 text-sm text-[#202C46] leading-relaxed focus:bg-white focus:border-[#238783] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-small-win"
                  className="block text-xs font-semibold text-[#556175] mb-1.5"
                >
                  Small Win (optional)
                </label>
                <input
                  id="edit-small-win"
                  type="text"
                  maxLength={220}
                  value={editSmallWin}
                  onChange={(e) => setEditSmallWin(e.target.value)}
                  placeholder="One positive step or accomplishment..."
                  className="w-full min-h-[42px] rounded-xl border border-[#202C46]/14 bg-[#F8F5EF] px-3.5 text-sm text-[#202C46] focus:bg-white focus:border-[#238783] focus:outline-none"
                />
              </div>

              {editError && (
                <p className="text-xs text-[#A34A34]" role="alert">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => setEditingEntry(null)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#202C46]/15 text-sm font-medium text-[#202C46] hover:bg-[#F8F5EF] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-75"
                >
                  {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isSavingEdit ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete this journal entry?"
        description="This entry will be permanently removed from your Cloud Firestore journal. This action cannot be undone."
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete Entry'}
        destructive
        onCancel={() => {
          if (!isDeleting) setPendingDeleteId(null);
        }}
        onConfirm={async () => {
          if (!pendingDeleteId || isDeleting) return;
          setIsDeleting(true);
          try {
            await onDeleteEntry(pendingDeleteId);
            setPendingDeleteId(null);
          } catch (err) {
            setActionError(
              err instanceof Error
                ? err.message
                : 'Could not delete entry. Please try again.'
            );
            setPendingDeleteId(null);
          } finally {
            setIsDeleting(false);
          }
        }}
      />
    </div>
  );
};
