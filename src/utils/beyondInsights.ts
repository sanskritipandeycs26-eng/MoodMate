import { getLocalDateKey, JOURNAL_TAGS, MOOD_DEFINITIONS } from '../data/demoStore';
import { JournalEntry, JournalTag, MoodLevel, SmallWin } from '../types/moodmate';

export interface MoodPatternObservation {
  id: string;
  category: 'High-Mood Context' | 'Lower-Mood Context' | 'Tag Pairing' | 'Weekly Rhythm' | 'Mood Range';
  headline: string;
  evidence: string;
  sampleSize: number;
  tone: 'teal' | 'lavender' | 'coral' | 'navy';
}

export interface SmartPromptSuggestion {
  id: string;
  question: string;
  contextReason: string;
}

export interface WeeklySelfReflectionData {
  hasEntries: boolean;
  weekEntryCount: number;
  weekAverage: string;
  dominantMoodLabel: string | null;
  topTags: Array<{ tag: JournalTag; count: number; avgMood: number }>;
  winsThisWeekCount: number;
  highlightHeadline: string | null;
  narrative: string;
}

/**
 * 1. Mood Pattern Discovery
 * Derives recurring mood & context-tag observations strictly from saved user entries.
 * Never fabricates analytics, diagnoses, or unsupported claims.
 */
export function discoverMoodPatterns(entries: JournalEntry[]): MoodPatternObservation[] {
  if (entries.length < 2) {
    return [];
  }

  const observations: MoodPatternObservation[] = [];

  // Aggregate per-tag statistics strictly from saved entries
  const tagStats = JOURNAL_TAGS.map((tag) => {
    const matched = entries.filter((e) => e.tags.includes(tag));
    const avg =
      matched.length > 0
        ? matched.reduce((sum, e) => sum + e.mood, 0) / matched.length
        : 0;
    return {
      tag,
      count: matched.length,
      avg,
    };
  }).filter((t) => t.count > 0);

  const overallAvg =
    entries.reduce((sum, e) => sum + e.mood, 0) / entries.length;

  // Highest-mood recurring context (prefer tags with >= 2 entries; fall back to >= 1 if sparse)
  const recurringTags = tagStats.filter((t) => t.count >= 2);
  const poolForContrast = recurringTags.length >= 2 ? recurringTags : tagStats;

  if (poolForContrast.length > 0) {
    const sortedHigh = [...poolForContrast].sort(
      (a, b) => b.avg - a.avg || b.count - a.count
    );
    const best = sortedHigh[0];
    if (best && best.avg >= overallAvg) {
      observations.push({
        id: 'pattern-high-context',
        category: 'High-Mood Context',
        headline: `${best.tag} entries average ${best.avg.toFixed(1)}/5`,
        evidence: `Across ${best.count} saved ${
          best.count === 1 ? 'entry' : 'entries'
        } tagged ${best.tag}, your recorded mood sits ${(best.avg - overallAvg).toFixed(
          1
        )} points above your ${overallAvg.toFixed(1)}/5 overall average.`,
        sampleSize: best.count,
        tone: 'teal',
      });
    }

    const sortedLow = [...poolForContrast].sort(
      (a, b) => a.avg - b.avg || b.count - a.count
    );
    const lowest = sortedLow[0];
    if (lowest && best && lowest.tag !== best.tag && lowest.avg < best.avg) {
      observations.push({
        id: 'pattern-low-context',
        category: 'Lower-Mood Context',
        headline: `${lowest.tag} coincides with lower mood (${lowest.avg.toFixed(1)}/5)`,
        evidence: `In ${lowest.count} ${
          lowest.count === 1 ? 'entry' : 'entries'
        } tagged ${lowest.tag}, mood averaged ${lowest.avg.toFixed(1)}/5 compared to ${best.avg.toFixed(
          1
        )}/5 with ${best.tag}.`,
        sampleSize: lowest.count,
        tone: 'lavender',
      });
    }
  }

  // Co-occurring tag pair discovery
  const pairMap = new Map<string, { pair: [JournalTag, JournalTag]; count: number; moodSum: number }>();
  for (const entry of entries) {
    if (entry.tags.length < 2) continue;
    const uniqueSorted = [...new Set(entry.tags)].sort();
    for (let i = 0; i < uniqueSorted.length; i++) {
      for (let j = i + 1; j < uniqueSorted.length; j++) {
        const a = uniqueSorted[i];
        const b = uniqueSorted[j];
        const key = `${a}__${b}`;
        const existing = pairMap.get(key);
        if (existing) {
          existing.count += 1;
          existing.moodSum += entry.mood;
        } else {
          pairMap.set(key, { pair: [a, b], count: 1, moodSum: entry.mood });
        }
      }
    }
  }

  const topPair = [...pairMap.values()].sort(
    (a, b) => b.count - a.count || b.moodSum / b.count - a.moodSum / a.count
  )[0];

  if (topPair && topPair.count >= 2) {
    const pairAvg = topPair.moodSum / topPair.count;
    observations.push({
      id: 'pattern-tag-pairing',
      category: 'Tag Pairing',
      headline: `${topPair.pair[0]} + ${topPair.pair[1]} appear together`,
      evidence: `You paired ${topPair.pair[0]} and ${topPair.pair[1]} in ${
        topPair.count
      } entries with an average rating of ${pairAvg.toFixed(1)}/5.`,
      sampleSize: topPair.count,
      tone: 'coral',
    });
  }

  // Weekday vs Weekend actual comparison (only if both exist in saved data)
  const weekdayEntries: JournalEntry[] = [];
  const weekendEntries: JournalEntry[] = [];
  for (const entry of entries) {
    const [y, m, d] = entry.date.split('-').map(Number);
    const dayOfWeek = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0).getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendEntries.push(entry);
    } else {
      weekdayEntries.push(entry);
    }
  }

  if (weekdayEntries.length >= 2 && weekendEntries.length >= 1) {
    const wdAvg =
      weekdayEntries.reduce((s, e) => s + e.mood, 0) / weekdayEntries.length;
    const weAvg =
      weekendEntries.reduce((s, e) => s + e.mood, 0) / weekendEntries.length;
    const diff = Math.abs(weAvg - wdAvg);
    if (diff >= 0.3) {
      observations.push({
        id: 'pattern-week-rhythm',
        category: 'Weekly Rhythm',
        headline:
          weAvg > wdAvg
            ? `Weekend entries run higher (${weAvg.toFixed(1)} vs ${wdAvg.toFixed(1)})`
            : `Weekday entries run higher (${wdAvg.toFixed(1)} vs ${weAvg.toFixed(1)})`,
        evidence: `Based on ${weekdayEntries.length} weekday and ${weekendEntries.length} weekend saved entries.`,
        sampleSize: entries.length,
        tone: 'navy',
      });
    }
  }

  // Fallback range summary if fewer contrasts were triggered
  if (observations.length < 2) {
    const moods = entries.map((e) => e.mood);
    const minMood = Math.min(...moods) as MoodLevel;
    const maxMood = Math.max(...moods) as MoodLevel;
    const steadyOrHigher = entries.filter((e) => e.mood >= 3).length;
    observations.push({
      id: 'pattern-mood-range',
      category: 'Mood Range',
      headline: `${steadyOrHigher} of ${entries.length} entries rated Steady or higher`,
      evidence: `Your saved entries span from ${MOOD_DEFINITIONS[minMood].label} (${minMood}/5) to ${MOOD_DEFINITIONS[maxMood].label} (${maxMood}/5), averaging ${overallAvg.toFixed(1)}/5.`,
      sampleSize: entries.length,
      tone: 'navy',
    });
  }

  return observations;
}

/**
 * 2. Smart Reflection Prompts
 * Returns grounded reflection questions tailored to the selected mood level and context tags.
 */
const TAG_PROMPTS_BY_TONE: Record<
  JournalTag,
  { low: string[]; balanced: string[] }
> = {
  Study: {
    low: [
      'Which single reading or problem set felt heaviest today, and how could you break it into one 20-minute piece?',
      'Did your study hours leave room for water, movement, or a genuine screen break?',
    ],
    balanced: [
      'What helped your attention stay grounded during today’s study block?',
      'Which concept felt clearer by the end of your session than when you started?',
    ],
  },
  Exam: {
    low: [
      'What part of upcoming assessment prep is creating the most noise right now, and what is one concrete step you can test tomorrow?',
      'Where could you trade passive rereading for one short practice check before resting?',
    ],
    balanced: [
      'What preparation habit helped you feel steadier about upcoming exams today?',
      'How can you protect your sleep tonight so recall stays sharp tomorrow?',
    ],
  },
  Work: {
    low: [
      'Which work responsibility carried over into your personal evening, and what boundary could close the loop tomorrow?',
      'What took more energy at work today than you expected?',
    ],
    balanced: [
      'What helped you protect deep focus or finish a key work task with less friction today?',
      'Was there a clear moment when you stepped away from work on time?',
    ],
  },
  Family: {
    low: [
      'What unspoken expectation or conversation with family lingered in the back of your mind today?',
      'What kind of space or patience do you need around family interactions tomorrow?',
    ],
    balanced: [
      'What small moment or conversation with family felt grounding today?',
      'Is there someone in your family you appreciated hearing from or helping today?',
    ],
  },
  Friends: {
    low: [
      'Did social time feel draining today because your battery was already low, or because you needed quieter company?',
      'Who is one friend you can message honestly without needing to perform?',
    ],
    balanced: [
      'What made time with friends feel easy or restorative today?',
      'How did stepping away from screens or tasks with someone else shift your mood?',
    ],
  },
  Health: {
    low: [
      'How did sleep, hydration, or movement show up in your energy levels today?',
      'What is one gentle physical reset—an early bedtime, stretching, or a quiet meal—you can offer yourself tonight?',
    ],
    balanced: [
      'Which physical habit (walking, rest, or nourishment) noticeably supported your clarity today?',
      'What signal from your body did you listen to early today?',
    ],
  },
  Relaxation: {
    low: [
      'Even if rest felt brief today, what stopped you from fully switching off?',
      'What 15-minute offline activity actually leaves you feeling quieter afterward?',
    ],
    balanced: [
      'What form of rest genuinely replenished your attention rather than just passing time?',
      'How can you keep a small pocket of unscheduled quiet in tomorrow’s schedule?',
    ],
  },
};

export function getSmartReflectionPrompts(
  mood: MoodLevel | null,
  tags: JournalTag[]
): SmartPromptSuggestion[] {
  const suggestions: SmartPromptSuggestion[] = [];
  const effectiveMood: MoodLevel = mood ?? 3;
  const moodDef = MOOD_DEFINITIONS[effectiveMood];
  const toneKey = effectiveMood <= 2 ? 'low' : 'balanced';

  // Tag-matched prompts
  for (const tag of tags) {
    const pool = TAG_PROMPTS_BY_TONE[tag]?.[toneKey] ?? [];
    if (pool.length > 0) {
      suggestions.push({
        id: `smart-${tag}-${effectiveMood}`,
        question: pool[0],
        contextReason: `Matched for ${moodDef.label} · ${tag}`,
      });
    }
  }

  // Mood-specific fallback / complementary prompt
  const moodSpecific: Record<MoodLevel, string> = {
    1: 'When today feels heavy, what is one obligation you can postpone or simplify so tonight stays quiet?',
    2: 'Where did your energy dip fastest today, and what small pause might soften tomorrow?',
    3: 'What kept today on an even keel even if nothing dramatic stood out?',
    4: 'What routine or choice contributed most to feeling clear-headed today?',
    5: 'What conditions—pacing, company, or rest—helped today feel genuinely energising?',
  };

  suggestions.push({
    id: `smart-mood-${effectiveMood}`,
    question: moodSpecific[effectiveMood],
    contextReason: `Tailored for ${moodDef.label} (${effectiveMood}/5)`,
  });

  if (tags.length === 0) {
    suggestions.push({
      id: 'smart-untagged-context',
      question:
        'Select one or two context tags above (like Study, Work, or Health) to tailor these reflection questions.',
      contextReason: 'Context-aware prompt tip',
    });
  }

  return suggestions;
}

/**
 * 3. Weekly Self-Reflection
 * Generates a factual weekly summary solely from actual entries & small wins in the last 7 days.
 */
export function generateWeeklySelfReflection(
  entries: JournalEntry[],
  smallWins: SmallWin[]
): WeeklySelfReflectionData {
  const last7Keys = new Set<string>();
  for (let i = 0; i < 7; i++) {
    last7Keys.add(getLocalDateKey(i));
  }

  const weekEntries = entries
    .filter((e) => last7Keys.has(e.date))
    .sort((a, b) => b.date.localeCompare(a.date));

  const winsThisWeek = smallWins.filter((w) => last7Keys.has(w.date));

  if (weekEntries.length === 0) {
    return {
      hasEntries: false,
      weekEntryCount: 0,
      weekAverage: '—',
      dominantMoodLabel: null,
      topTags: [],
      winsThisWeekCount: winsThisWeek.length,
      highlightHeadline: null,
      narrative:
        winsThisWeek.length > 0
          ? `You recorded ${winsThisWeek.length} small ${
              winsThisWeek.length === 1 ? 'win' : 'wins'
            } over the past seven days, with no mood check-ins logged yet. Add a check-in to connect your daily wins with mood patterns.`
          : 'No journal entries have been logged in the past seven days yet. Once you record check-ins this week, a summary of your moods, frequent contexts, and small wins will appear here.',
    };
  }

  const avgNum =
    weekEntries.reduce((s, e) => s + e.mood, 0) / weekEntries.length;
  const weekAverage = avgNum.toFixed(1);

  const moodCounts: Record<MoodLevel, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const e of weekEntries) {
    moodCounts[e.mood] += 1;
  }
  const topMoodTuple = (Object.entries(moodCounts) as Array<[string, number]>).sort(
    (a, b) => b[1] - a[1]
  )[0];
  const dominantMoodLabel = topMoodTuple
    ? MOOD_DEFINITIONS[Number(topMoodTuple[0]) as MoodLevel].label
    : null;

  const tagBuckets: Record<string, { count: number; moodSum: number }> = {};
  for (const entry of weekEntries) {
    for (const tag of entry.tags) {
      if (!tagBuckets[tag]) tagBuckets[tag] = { count: 0, moodSum: 0 };
      tagBuckets[tag].count += 1;
      tagBuckets[tag].moodSum += entry.mood;
    }
  }

  const topTags = Object.entries(tagBuckets)
    .map(([tag, data]) => ({
      tag: tag as JournalTag,
      count: data.count,
      avgMood: data.moodSum / data.count,
    }))
    .sort((a, b) => b.count - a.count || b.avgMood - a.avgMood)
    .slice(0, 3);

  const highestEntry = [...weekEntries].sort(
    (a, b) => b.mood - a.mood || b.date.localeCompare(a.date)
  )[0];

  const tagPhrase =
    topTags.length > 0
      ? `Most frequent ${
          topTags.length === 1 ? 'context was' : 'contexts were'
        } ${topTags.map((t) => `${t.tag} (${t.count})`).join(' and ')}.`
      : 'No context tags were attached to this week’s entries.';

  const winsPhrase =
    winsThisWeek.length > 0
      ? ` Alongside that, you logged ${winsThisWeek.length} daily small ${
          winsThisWeek.length === 1 ? 'win' : 'wins'
        }.`
      : '';

  const narrative = `Over the last seven days, you recorded ${
    weekEntries.length
  } ${
    weekEntries.length === 1 ? 'entry' : 'entries'
  } with an average mood of ${weekAverage}/5${
    dominantMoodLabel ? ` (most often "${dominantMoodLabel}")` : ''
  }. ${tagPhrase}${winsPhrase}`;

  return {
    hasEntries: true,
    weekEntryCount: weekEntries.length,
    weekAverage,
    dominantMoodLabel,
    topTags,
    winsThisWeekCount: winsThisWeek.length,
    highlightHeadline: highestEntry ? highestEntry.title : null,
    narrative,
  };
}
