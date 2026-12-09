import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  BookOpen,
  Check,
  Compass,
  Loader2,
  PenLine,
  RefreshCw,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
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
} from '../types/moodmate';
import { MoodGlyph } from '../components/MoodGlyph';
import {
  EditorialCornerMotif,
  EmptyStateIllustration,
} from '../components/WellnessIllustrations';

interface TrendsPageProps {
  entries: JournalEntry[];
  isLoading?: boolean;
  loadError?: string | null;
  onRetryLoad?: () => void;
  weeklyTakeaway: string;
  onSaveTakeaway: (note: string) => Promise<void>;
  onOpenCheckIn: () => void;
  aiInsights?: PersonalizedWeeklyInsights | null;
  isLoadingAi?: boolean;
  aiError?: string | null;
  onRefreshAi?: () => void;
}

interface DayPoint {
  index: number;
  dateKey: string;
  shortDay: string;
  avgMood: number | null;
  dayEntries: JournalEntry[];
}

function buildSmoothBezierPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(
      1
    )} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export const TrendsPage: React.FC<TrendsPageProps> = ({
  entries,
  isLoading = false,
  loadError = null,
  onRetryLoad,
  weeklyTakeaway,
  onSaveTakeaway,
  onOpenCheckIn,
  aiInsights = null,
  isLoadingAi = false,
  aiError = null,
  onRefreshAi,
}) => {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null);
  const [takeawayDraft, setTakeawayDraft] = useState(weeklyTakeaway);
  const [takeawaySavedFlag, setTakeawaySavedFlag] = useState(false);
  const [isSavingTakeaway, setIsSavingTakeaway] = useState(false);
  const [takeawayError, setTakeawayError] = useState<string | null>(null);

  useEffect(() => {
    setTakeawayDraft(weeklyTakeaway);
  }, [weeklyTakeaway]);

  const sevenDayData: DayPoint[] = useMemo(() => {
    const list: DayPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const key = getLocalDateKey(i);
      const [y, m, d] = key.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
      const dayEntries = entries.filter((e) => e.date === key);
      const avg =
        dayEntries.length > 0
          ? dayEntries.reduce((acc, cur) => acc + cur.mood, 0) / dayEntries.length
          : null;
      list.push({
        index: 6 - i,
        dateKey: key,
        shortDay: i === 0 ? 'Today' : dt.toLocaleDateString('en-US', { weekday: 'short' }),
        avgMood: avg,
        dayEntries,
      });
    }
    return list;
  }, [entries]);

  const summary = useMemo(() => {
    const totalEntries = entries.length;
    const allAvg =
      totalEntries > 0
        ? (entries.reduce((sum, e) => sum + e.mood, 0) / totalEntries).toFixed(1)
        : '—';

    const weekEntries = sevenDayData.flatMap((d) => d.dayEntries);
    const weekAvgNum =
      weekEntries.length > 0
        ? weekEntries.reduce((sum, e) => sum + e.mood, 0) / weekEntries.length
        : 0;
    const weekAvg = weekEntries.length > 0 ? weekAvgNum.toFixed(1) : '—';

    const daysLoggedWeek = sevenDayData.filter((d) => d.dayEntries.length > 0).length;

    const moodCounts: Record<MoodLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const e of entries) {
      moodCounts[e.mood] += 1;
    }
    const dominantMoodEntry = (Object.entries(moodCounts) as Array<[string, number]>).sort(
      (a, b) => b[1] - a[1]
    )[0];
    const dominantMood =
      totalEntries > 0 && dominantMoodEntry
        ? MOOD_DEFINITIONS[Number(dominantMoodEntry[0]) as MoodLevel]
        : null;

    return {
      totalEntries,
      allAvg,
      weekAvg,
      weekAvgNum,
      daysLoggedWeek,
      dominantMood,
    };
  }, [entries, sevenDayData]);

  const tagStats = useMemo(() => {
    const map: Record<JournalTag, { count: number; moodSum: number }> = {
      Study: { count: 0, moodSum: 0 },
      Exam: { count: 0, moodSum: 0 },
      Work: { count: 0, moodSum: 0 },
      Family: { count: 0, moodSum: 0 },
      Friends: { count: 0, moodSum: 0 },
      Health: { count: 0, moodSum: 0 },
      Relaxation: { count: 0, moodSum: 0 },
    };

    for (const entry of entries) {
      for (const tag of entry.tags) {
        if (map[tag]) {
          map[tag].count += 1;
          map[tag].moodSum += entry.mood;
        }
      }
    }

    const totalTagUses = Object.values(map).reduce((s, item) => s + item.count, 0);

    return JOURNAL_TAGS.map((tag) => {
      const data = map[tag];
      return {
        tag,
        count: data.count,
        avgMood: data.count > 0 ? data.moodSum / data.count : 0,
        sharePct: totalTagUses > 0 ? Math.round((data.count / totalTagUses) * 100) : 0,
      };
    })
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count || b.avgMood - a.avgMood);
  }, [entries]);

  const autoReflectionText = useMemo(() => {
    if (entries.length === 0) {
      return 'Log a few check-ins across the week to generate a pattern summary comparing your energy levels and context tags.';
    }
    const sortedByMood = [...tagStats].sort((a, b) => b.avgMood - a.avgMood);
    const highestTag = sortedByMood[0];
    const lowestTag = sortedByMood[sortedByMood.length - 1];

    if (highestTag && lowestTag && highestTag.tag !== lowestTag.tag) {
      return `Across ${entries.length} saved entries, "${highestTag.tag}" correlates with your highest average mood (${highestTag.avgMood.toFixed(
        1
      )}/5), while "${lowestTag.tag}" shows a lower average (${lowestTag.avgMood.toFixed(
        1
      )}/5). Building small buffers around ${lowestTag.tag.toLowerCase()} blocks could steady your week.`;
    }
    return `You have logged ${summary.daysLoggedWeek} of the last 7 days with a weekly mood average of ${summary.weekAvg}/5. Keep tagging context areas to surface clearer weekly contrasts.`;
  }, [entries.length, tagStats, summary.daysLoggedWeek, summary.weekAvg]);

  // SVG Chart Geometry
  const chartW = 700;
  const chartH = 240;
  const padL = 56;
  const padR = 26;
  const padT = 22;
  const padB = 36;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const getX = (idx: number) => padL + (idx / 6) * plotW;
  const getY = (val: number) => padT + ((5 - val) / 4) * plotH;

  const validPoints = sevenDayData
    .filter((d) => d.avgMood !== null)
    .map((d) => ({
      ...d,
      x: getX(d.index),
      y: getY(d.avgMood as number),
    }));

  const smoothLinePath = buildSmoothBezierPath(validPoints);
  const smoothAreaPath =
    validPoints.length > 1
      ? `${smoothLinePath} L ${validPoints[validPoints.length - 1].x.toFixed(1)} ${(
          padT + plotH
        ).toFixed(1)} L ${validPoints[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activeDay =
    selectedDayIdx !== null
      ? sevenDayData[selectedDayIdx]
      : [...sevenDayData].reverse().find((d) => d.avgMood !== null) ?? sevenDayData[6];

  const activeRoundedMood =
    activeDay.avgMood !== null ? (Math.round(activeDay.avgMood) as MoodLevel) : null;

  const handleTakeawaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingTakeaway) return;
    setTakeawayError(null);
    setIsSavingTakeaway(true);
    try {
      await onSaveTakeaway(takeawayDraft.trim());
      setTakeawaySavedFlag(true);
      window.setTimeout(() => setTakeawaySavedFlag(false), 2000);
    } catch (err) {
      setTakeawayError(
        err instanceof Error
          ? err.message
          : 'Could not save weekly takeaway. Please try again.'
      );
    } finally {
      setIsSavingTakeaway(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#202C46]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#75649D]">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>
              Pattern Insights · {entries.length} saved {entries.length === 1 ? 'entry' : 'entries'}
            </span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#202C46] mt-1 tracking-tight">
            Weekly Mood Trends
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenCheckIn}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] active:scale-[0.98] text-white text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-sm shadow-[#238783]/20 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <PenLine className="w-3.5 h-3.5" />
          <span>Log Today</span>
        </button>
      </div>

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

      {/* Visually Distinct Key Metrics */}
      <section aria-label="Mood statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Deep Navy Hero Average Mood */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#202C46] via-[#253454] to-[#1A5056] text-white p-5 flex flex-col justify-between mm-card-hover">
          <EditorialCornerMotif
            variant="teal"
            className="absolute -right-8 -top-8 w-28 h-28 opacity-40 pointer-events-none"
          />
          <span className="relative z-10 inline-flex items-center gap-1.5 text-xs text-[#C6D0E1]">
            <Activity className="w-3.5 h-3.5 text-[#74CCC8]" />
            <span>7-Day Average Mood</span>
          </span>
          <div className="relative z-10 mt-3 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-bold tabular-nums">
                {summary.weekAvg}
              </span>
              <span className="text-xs text-[#A5B1C7] tabular-nums">/ 5.0</span>
            </div>
            <span className="text-[11px] font-mono text-[#74CCC8] tabular-nums">
              {summary.daysLoggedWeek}/7d
            </span>
          </div>
        </div>

        {/* Card 2: Teal Mist All-Time Average */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F4FBF9] via-white to-[#E4F3F2]/85 border border-[#238783]/22 p-5 flex flex-col justify-between mm-card-hover">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#1A6A67] font-medium">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>All-Time Average</span>
          </span>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-[#202C46] tabular-nums">
              {summary.allAvg}
            </span>
            <span className="text-xs text-[#1A6A67] tabular-nums">/ 5.0</span>
          </div>
        </div>

        {/* Card 3: Soft Lavender Total Entries */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FAF8FD] via-white to-[#E9E3F5]/85 border border-[#75649D]/22 p-5 flex flex-col justify-between mm-card-hover">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#4E3F73] font-medium">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Total Entries</span>
          </span>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-bold text-[#202C46] tabular-nums">
              {summary.totalEntries}
            </span>
            <span className="text-xs font-medium text-[#4E3F73] tabular-nums">
              Synced to account
            </span>
          </div>
        </div>

        {/* Card 4: Soft Coral Dominant State */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#FFF9F7] via-white to-[#FCEEE9]/85 border border-[#E99A85]/40 p-5 flex flex-col justify-between mm-card-hover">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#A34A34] font-medium">
            <Compass className="w-3.5 h-3.5" />
            <span>Most Common State</span>
          </span>
          <div className="mt-3 flex items-center gap-2.5">
            {summary.dominantMood ? (
              <>
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border border-white shadow-xs ${summary.dominantMood.softBgClass} ${summary.dominantMood.textClass}`}
                >
                  <MoodGlyph level={summary.dominantMood.level} size={20} />
                </span>
                <span className="font-display text-xl font-bold text-[#202C46] truncate">
                  {summary.dominantMood.label}
                </span>
              </>
            ) : (
              <span className="font-display text-xl font-bold text-[#202C46]">—</span>
            )}
          </div>
        </div>
      </section>

      {/* 7-Day Smooth Curve Interactive Mood Chart */}
      <section
        aria-labelledby="seven-day-chart-heading"
        className="rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#F5F1EA] border border-[#202C46]/10 p-5 sm:p-8 mm-card-shadow"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2
              id="seven-day-chart-heading"
              className="font-display text-lg font-semibold text-[#202C46]"
            >
              Seven-Day Mood Trajectory
            </h2>
            <p className="text-xs text-[#556175] mt-0.5">
              Hover or select any day node to inspect that day&apos;s mood and headline
            </p>
          </div>
          <div className="text-xs text-[#556175] font-mono tabular-nums">
            1 Heavy — 5 Energised
          </div>
        </div>

        {isLoading && entries.length === 0 ? (
          <div
            aria-busy="true"
            aria-label="Loading weekly mood trends"
            className="h-56 rounded-2xl bg-[#F8F5EF] border border-[#202C46]/8 animate-pulse"
          />
        ) : validPoints.length === 0 ? (
          <div className="py-12 px-4 text-center bg-[#F8F5EF] rounded-2xl border border-[#202C46]/6">
            <EmptyStateIllustration variant="chart" className="mb-3" />
            <p className="font-display text-base font-semibold text-[#202C46]">
              No mood entries recorded in the past seven days.
            </p>
            <p className="text-xs text-[#556175] mt-1">
              Log a quick check-in to start tracing your seven-day trajectory.
            </p>
            <button
              type="button"
              onClick={onOpenCheckIn}
              className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-[#238783] hover:bg-[#1A6A67] text-white text-xs font-semibold transition-colors"
            >
              Log Today Check-in
            </button>
          </div>
        ) : (
          <>
            <div className="w-full overflow-x-auto rounded-2xl bg-[#F8F5EF]/75 border border-[#202C46]/6 p-3 sm:p-4">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full min-w-[500px] h-auto select-none"
                role="img"
                aria-label="Seven-day smooth mood curve from level 1 to 5"
              >
                <defs>
                  <linearGradient id="moodAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#238783" stopOpacity="0.28" />
                    <stop offset="65%" stopColor="#E9E3F5" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#F8F5EF" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="moodStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#75649D" />
                    <stop offset="50%" stopColor="#238783" />
                    <stop offset="100%" stopColor="#DF7D65" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines + Mood Labels */}
                {([1, 2, 3, 4, 5] as MoodLevel[]).map((lvl) => {
                  const y = getY(lvl);
                  return (
                    <g key={lvl}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="#202C46"
                        strokeOpacity="0.08"
                        strokeDasharray="3 4"
                      />
                      <text
                        x={padL - 12}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[#556175] text-[10.5px] font-medium"
                      >
                        {MOOD_DEFINITIONS[lvl].shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Active Day Vertical Guide */}
                <line
                  x1={getX(activeDay.index)}
                  x2={getX(activeDay.index)}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="#238783"
                  strokeOpacity="0.32"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />

                {/* Smooth Area & Curve */}
                {smoothAreaPath && (
                  <path d={smoothAreaPath} fill="url(#moodAreaGrad)" />
                )}
                {smoothLinePath && (
                  <path
                    d={smoothLinePath}
                    fill="none"
                    stroke="url(#moodStrokeGrad)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                )}

                {/* Day Columns + Interactive Nodes */}
                {sevenDayData.map((day) => {
                  const x = getX(day.index);
                  const isActive = activeDay.index === day.index;
                  const rounded = day.avgMood
                    ? (Math.round(day.avgMood) as MoodLevel)
                    : null;
                  const accent = rounded ? MOOD_DEFINITIONS[rounded].accentHex : '#9AA3B2';

                  return (
                    <g key={day.dateKey}>
                      <text
                        x={x}
                        y={chartH - 10}
                        textAnchor="middle"
                        className={`text-[11px] ${
                          isActive ? 'fill-[#202C46] font-bold' : 'fill-[#556175]'
                        }`}
                      >
                        {day.shortDay}
                      </text>

                      {day.avgMood !== null && (
                        <g
                          tabIndex={0}
                          role="button"
                          aria-label={`${formatReadableDate(day.dateKey)}, mood ${day.avgMood.toFixed(1)} out of 5`}
                          onClick={() => setSelectedDayIdx(day.index)}
                          onMouseEnter={() => setSelectedDayIdx(day.index)}
                          onFocus={() => setSelectedDayIdx(day.index)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedDayIdx(day.index);
                            }
                          }}
                          className="cursor-pointer outline-none"
                        >
                          <circle
                            cx={x}
                            cy={getY(day.avgMood)}
                            r={isActive ? 16 : 11}
                            fill={accent}
                            fillOpacity={isActive ? 0.22 : 0.09}
                          />
                          <circle
                            cx={x}
                            cy={getY(day.avgMood)}
                            r={isActive ? 7 : 5}
                            fill="#FFFFFF"
                            stroke={accent}
                            strokeWidth={isActive ? 3 : 2.5}
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Active Day Detail Strip */}
            <div className="mt-5 rounded-2xl bg-white border border-[#202C46]/10 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 text-[#202C46]">
                {activeRoundedMood && (
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${MOOD_DEFINITIONS[activeRoundedMood].softBgClass} ${MOOD_DEFINITIONS[activeRoundedMood].textClass}`}
                  >
                    <MoodGlyph level={activeRoundedMood} size={17} />
                  </span>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[#556175] tabular-nums">
                    {formatReadableDate(activeDay.dateKey)}
                  </span>
                  <span aria-hidden="true">·</span>
                  {activeDay.avgMood !== null && activeRoundedMood ? (
                    <span className="font-semibold">
                      {activeDay.avgMood.toFixed(1)}/5 ({MOOD_DEFINITIONS[activeRoundedMood].label})
                    </span>
                  ) : (
                    <span className="text-[#556175]">No check-in logged</span>
                  )}
                </div>
              </div>
              {activeDay.dayEntries[0] && (
                <p className="text-xs text-[#556175] truncate max-w-md">
                  “{activeDay.dayEntries[0].title}”
                </p>
              )}
            </div>
          </>
        )}
      </section>

      {/* Frequently Used Tags & Weekly Reflection */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Tag Frequency & Mood Correlation */}
        <section
          aria-labelledby="frequent-tags-heading"
          className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-white via-[#FCFBF8] to-[#E4F3F2]/45 border border-[#202C46]/10 p-6 sm:p-7 mm-card-shadow"
        >
          <div className="flex items-center gap-2 mb-1">
            <Tag className="w-4 h-4 text-[#238783]" />
            <h2
              id="frequent-tags-heading"
              className="font-display text-lg font-semibold text-[#202C46]"
            >
              Frequently Used Tags
            </h2>
          </div>
          <p className="text-xs text-[#556175] mb-6">
            Frequency and average mood rating across your tagged life areas
          </p>

          {tagStats.length === 0 ? (
            <div className="py-6 text-center">
              <EmptyStateIllustration variant="patterns" className="mb-2" />
              <p className="text-sm text-[#556175]">
                Add context tags (Study, Work, Health, etc.) to your check-ins to see patterns here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tagStats.map((item, idx) => {
                const barGradient =
                  idx % 3 === 0
                    ? 'linear-gradient(90deg, #238783, #74CCC8)'
                    : idx % 3 === 1
                      ? 'linear-gradient(90deg, #75649D, #A597CA)'
                      : 'linear-gradient(90deg, #DF7D65, #E99A85)';
                return (
                  <div key={item.tag} className="group">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-[#202C46]">{item.tag}</span>
                      <span className="text-[#556175] font-mono tabular-nums">
                        {item.count} {item.count === 1 ? 'entry' : 'entries'} · Avg{' '}
                        {item.avgMood.toFixed(1)}/5
                      </span>
                    </div>
                    <div className="w-full h-3.5 rounded-full bg-white overflow-hidden border border-[#202C46]/8 p-0.5">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(14, item.sharePct)}%`,
                          background: barGradient,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Weekly Reflection */}
        <section
          aria-labelledby="weekly-reflection-heading"
          className="relative overflow-hidden lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#E9E3F5]/80 via-[#F8F5EF] to-[#FCEEE9]/75 border border-[#75649D]/22 p-6 sm:p-7 flex flex-col justify-between mm-card-shadow"
        >
          <EditorialCornerMotif
            variant="coral"
            className="absolute -right-8 -top-8 w-40 h-40 pointer-events-none"
          />
          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4E3F73]">
                <Sparkles className="w-3.5 h-3.5" />
                <span id="weekly-reflection-heading">Weekly Reflection</span>
              </div>
              {entries.length > 0 && onRefreshAi && (
                <button
                  type="button"
                  disabled={isLoadingAi}
                  onClick={onRefreshAi}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white/85 hover:bg-white border border-[#202C46]/12 disabled:opacity-60 text-[11px] font-semibold text-[#202C46] inline-flex items-center gap-1.5 transition-colors"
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

            {entries.length === 0 ? (
              <p className="mt-1 text-sm sm:text-[15px] text-[#202C46] leading-relaxed">
                {autoReflectionText}
              </p>
            ) : isLoadingAi && !aiInsights ? (
              <div
                aria-busy="true"
                aria-label="Generating personalized weekly reflection"
                className="space-y-2.5 py-1"
              >
                <div className="h-3.5 w-full rounded bg-white/80 animate-pulse" />
                <div className="h-3.5 w-11/12 rounded bg-white/80 animate-pulse" />
                <div className="h-3.5 w-3/4 rounded bg-white/80 animate-pulse" />
                <p className="text-xs text-[#556175] pt-1">
                  Generating a personalized reflection from your mood ratings and tags...
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {aiError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#FCEEE9] border border-[#E99A85]/60 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8D3B26]"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#A34A34]" />
                      <span>{aiError}</span>
                    </div>
                    {onRefreshAi && (
                      <button
                        type="button"
                        onClick={onRefreshAi}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#E99A85]/60 font-semibold text-[#A34A34] hover:bg-[#FFF9F7]"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                {aiInsights && (
                  <>
                    <p className="mt-1 text-sm sm:text-[15px] text-[#202C46] leading-relaxed">
                      {aiInsights.weeklyReflection}
                    </p>
                    {aiInsights.gentleNextStep && (
                      <p className="text-xs sm:text-[13px] text-[#3A465C] bg-white/80 rounded-xl border border-[#202C46]/8 px-3.5 py-2.5 leading-relaxed">
                        <span className="font-semibold text-[#238783]">Gentle cue: </span>
                        {aiInsights.gentleNextStep}
                      </p>
                    )}
                    <p className="text-[11px] text-[#556175]">
                      Personalized with Gemini using mood ratings &amp; tags only · Private journal text stays off AI
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={handleTakeawaySubmit}
            className="relative z-10 mt-6 pt-5 border-t border-[#202C46]/10"
          >
            <label
              htmlFor="weekly-takeaway"
              className="block text-xs font-semibold text-[#202C46] mb-2"
            >
              Personal Weekly Takeaway
            </label>
            <textarea
              id="weekly-takeaway"
              rows={3}
              value={takeawayDraft}
              onChange={(e) => setTakeawayDraft(e.target.value)}
              placeholder="Write one intention or observation to carry into next week..."
              className="w-full rounded-2xl border border-[#202C46]/12 bg-white/95 p-3.5 text-sm text-[#202C46] leading-relaxed focus:bg-white focus:border-[#238783] focus:outline-none transition-colors"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-[#556175]">
                Saved privately to your MoodMate account
              </span>
              <button
                type="submit"
                disabled={isSavingTakeaway}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#202C46] hover:bg-[#2D3C5E] active:scale-[0.98] disabled:opacity-70 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
              >
                {isSavingTakeaway ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  takeawaySavedFlag && <Check className="w-3.5 h-3.5 text-[#74CCC8]" />
                )}
                <span>
                  {isSavingTakeaway
                    ? 'Saving...'
                    : takeawaySavedFlag
                      ? 'Saved'
                      : 'Save Takeaway'}
                </span>
              </button>
            </div>
            {takeawayError && (
              <p className="mt-2 text-xs text-[#A34A34]" role="alert">
                {takeawayError}
              </p>
            )}
          </form>
        </section>
      </div>
    </div>
  );
};
