import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type AllowedMoodLevel = 1 | 2 | 3 | 4 | 5;
export type AllowedTag =
  | 'Study'
  | 'Exam'
  | 'Work'
  | 'Family'
  | 'Friends'
  | 'Health'
  | 'Relaxation';
export type AllowedRole = 'Student' | 'Working Adult' | 'Both';
export type InsightTone = 'teal' | 'lavender' | 'coral' | 'navy';

export interface SanitizedMoodSignal {
  date: string;
  moodRating: AllowedMoodLevel;
  moodLabel: string;
  tags: AllowedTag[];
}

export interface BeyondMoodAiInsight {
  id: string;
  title: string;
  observation: string;
  reflectionPrompt: string;
  tone: InsightTone;
}

export interface PersonalizedWeeklyInsightsResponse {
  weeklyReflection: string;
  gentleNextStep: string;
  beyondInsights: BeyondMoodAiInsight[];
  generatedAt: string;
  model: string;
  entryCountUsed: number;
}

const GEMINI_MODEL = 'gemini-4-hydrogen';

const MOOD_LABELS: Record<AllowedMoodLevel, string> = {
  1: 'Heavy',
  2: 'Drained',
  3: 'Steady',
  4: 'Clear',
  5: 'Energised',
};

const ALLOWED_TAGS_SET = new Set<string>([
  'Study',
  'Exam',
  'Work',
  'Family',
  'Friends',
  'Health',
  'Relaxation',
]);

const ALLOWED_ROLES_SET = new Set<string>(['Student', 'Working Adult', 'Both']);

export class GeminiConfigurationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.name = 'GeminiConfigurationError';
    this.statusCode = statusCode;
  }
}

export class GeminiUpstreamError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = 'GeminiUpstreamError';
    this.statusCode = statusCode;
  }
}

export function isGeminiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiConfigurationError(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI reflections.',
      503
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Strictly sanitizes incoming check-in metadata so only dates, mood ratings (1-5),
 * and allowlisted context tags reach Gemini. Private journal text is never accepted.
 */
export function sanitizeMoodSignals(rawSignals: unknown): SanitizedMoodSignal[] {
  if (!Array.isArray(rawSignals)) {
    return [];
  }

  const sanitized: SanitizedMoodSignal[] = [];

  for (const item of rawSignals.slice(0, 60)) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;

    const date = typeof candidate.date === 'string' ? candidate.date.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;

    const ratingNum = Number(candidate.moodRating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) continue;
    const moodRating = ratingNum as AllowedMoodLevel;

    const tagsRaw = Array.isArray(candidate.tags) ? candidate.tags : [];
    const tags = Array.from(
      new Set(
        tagsRaw
          .filter((t): t is string => typeof t === 'string')
          .map((t) => t.trim())
          .filter((t): t is AllowedTag => ALLOWED_TAGS_SET.has(t))
      )
    );

    sanitized.push({
      date,
      moodRating,
      moodLabel: MOOD_LABELS[moodRating],
      tags,
    });
  }

  return sanitized.sort((a, b) => b.date.localeCompare(a.date));
}

export function sanitizeUserRole(rawRole: unknown): AllowedRole {
  if (typeof rawRole === 'string' && ALLOWED_ROLES_SET.has(rawRole)) {
    return rawRole as AllowedRole;
  }
  return 'Both';
}

function getRecentSevenDayCutoff(): string {
  const now = new Date();
  now.setDate(now.getDate() - 6);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildCompactAnalyticsSummary(signals: SanitizedMoodSignal[]) {
  const cutoff = getRecentSevenDayCutoff();
  const recentSignals = signals.filter((s) => s.date >= cutoff);
  const focusSignals = recentSignals.length > 0 ? recentSignals : signals.slice(0, 7);

  const overallAvg =
    signals.reduce((sum, s) => sum + s.moodRating, 0) / signals.length;
  const focusAvg =
    focusSignals.reduce((sum, s) => sum + s.moodRating, 0) / focusSignals.length;

  const tagMap = new Map<AllowedTag, { count: number; sum: number }>();
  for (const s of signals) {
    for (const tag of s.tags) {
      const prev = tagMap.get(tag) ?? { count: 0, sum: 0 };
      tagMap.set(tag, { count: prev.count + 1, sum: prev.sum + s.moodRating });
    }
  }

  const tagBreakdown = Array.from(tagMap.entries())
    .map(([tag, data]) => ({
      tag,
      count: data.count,
      avgMood: Number((data.sum / data.count).toFixed(2)),
    }))
    .sort((a, b) => b.count - a.count || b.avgMood - a.avgMood);

  return {
    totalCheckIns: signals.length,
    recentSevenDayCheckIns: recentSignals.length,
    overallAverageMood: Number(overallAvg.toFixed(2)),
    recentAverageMood: Number(focusAvg.toFixed(2)),
    recentTimeline: focusSignals.slice(0, 14).map((s) => ({
      date: s.date,
      moodRating: s.moodRating,
      moodLabel: s.moodLabel,
      tags: s.tags,
    })),
    tagBreakdown,
  };
}

async function generateWithRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;
  const delaysMs = [0, 600, 1500];

  for (let attempt = 0; attempt < delaysMs.length; attempt++) {
    if (delaysMs[attempt] > 0) {
      await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
    }
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      const isRetryable = status === 0 || status >= 500 || status === 429;
      if (!isRetryable || attempt === delaysMs.length - 1) {
        break;
      }
    }
  }

  throw lastError;
}

function mapGeminiError(err: unknown): GeminiUpstreamError {
  if (err instanceof GeminiConfigurationError) {
    return new GeminiUpstreamError(err.message, err.statusCode);
  }

  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 502;

  if (
    status === 400 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|API key/i.test(rawMessage)
  ) {
    return new GeminiUpstreamError(
      'The configured GEMINI_API_KEY was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      502
    );
  }

  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return new GeminiUpstreamError(
      'Gemini AI quota is temporarily reached. Please wait a moment and try again.',
      429
    );
  }

  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return new GeminiUpstreamError(
      'The requested Gemini model was not found. Please try again shortly.',
      502
    );
  }

  return new GeminiUpstreamError(
    'Unable to generate AI reflection right now. Please try again in a moment.',
    502
  );
}

export async function generatePersonalizedMoodInsights(
  signals: SanitizedMoodSignal[],
  role: AllowedRole
): Promise<PersonalizedWeeklyInsightsResponse> {
  if (signals.length === 0) {
    throw new GeminiUpstreamError(
      'At least one mood check-in is required to generate AI insights.',
      400
    );
  }

  const ai = getGeminiClient();
  const summary = buildCompactAnalyticsSummary(signals);

  const systemInstruction = [
    'You are the reflective wellness companion inside MoodMate, a private mood and journaling app for students and working adults.',
    'Write in a calm, warm, gender-neutral, supportive editorial tone.',
    'STRICT PRIVACY RULE: You only receive numerical mood ratings (1 Heavy, 2 Drained, 3 Steady, 4 Clear, 5 Energised) and life-context tags (Study, Exam, Work, Family, Friends, Health, Relaxation). Do not claim to have read private journal text or invent events not visible in the ratings and tags.',
    'STRICT SAFETY RULE: Never provide medical diagnoses, mental health disorder labels, clinical assessments, therapy advice, or treatment recommendations. Keep all observations gentle, non-clinical, and grounded in the numbers and tags provided.',
    'Keep weeklyReflection to 2–3 concise sentences (45–80 words). Keep gentleNextStep to 1 supportive sentence (under 28 words). Generate 2 or 3 distinct beyondInsights grounded in tag/rating patterns (each observation 1–2 concise sentences, plus 1 thoughtful reflectionPrompt question).',
  ].join(' ');

  const prompt = [
    `User focus routine: ${role}.`,
    'Analyze this anonymized mood-rating and context-tag summary and return structured JSON:',
    JSON.stringify(summary),
  ].join('\n');

  try {
    const response = await generateWithRetry(() =>
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              weeklyReflection: {
                type: Type.STRING,
                description:
                  'Supportive 2-3 sentence weekly mood reflection referencing actual mood ratings and context tags.',
              },
              gentleNextStep: {
                type: Type.STRING,
                description:
                  'One calm, practical, non-clinical reflection cue or habit intention for the coming days.',
              },
              beyondInsights: {
                type: Type.ARRAY,
                description:
                  'Two or three supportive pattern insights derived strictly from mood ratings and context tags.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: 'Short 3-7 word editorial heading for the insight.',
                    },
                    observation: {
                      type: Type.STRING,
                      description:
                        '1-2 supportive sentences citing the observed mood/tag relationship without clinical claims.',
                    },
                    reflectionPrompt: {
                      type: Type.STRING,
                      description:
                        'One open-ended reflective question the user can answer in their journal.',
                    },
                    tone: {
                      type: Type.STRING,
                      description: 'One of: teal, lavender, coral, navy.',
                    },
                  },
                  required: ['title', 'observation', 'reflectionPrompt', 'tone'],
                },
              },
            },
            required: ['weeklyReflection', 'gentleNextStep', 'beyondInsights'],
          },
        },
      })
    );

    const rawJson = (response.text ?? '').trim();
    if (!rawJson) {
      throw new GeminiUpstreamError('Gemini returned an empty response.', 502);
    }

    const parsed = JSON.parse(rawJson) as {
      weeklyReflection?: unknown;
      gentleNextStep?: unknown;
      beyondInsights?: Array<{
        title?: unknown;
        observation?: unknown;
        reflectionPrompt?: unknown;
        tone?: unknown;
      }>;
    };

    const weeklyReflection =
      typeof parsed.weeklyReflection === 'string' && parsed.weeklyReflection.trim()
        ? parsed.weeklyReflection.trim()
        : '';
    const gentleNextStep =
      typeof parsed.gentleNextStep === 'string' && parsed.gentleNextStep.trim()
        ? parsed.gentleNextStep.trim()
        : '';

    const allowedTones = new Set<InsightTone>(['teal', 'lavender', 'coral', 'navy']);
    const fallbackTones: InsightTone[] = ['teal', 'lavender', 'coral'];

    const beyondInsights: BeyondMoodAiInsight[] = Array.isArray(parsed.beyondInsights)
      ? parsed.beyondInsights
          .slice(0, 3)
          .map((item, idx) => {
            const toneCandidate =
              typeof item?.tone === 'string' ? (item.tone as InsightTone) : undefined;
            const tone: InsightTone =
              toneCandidate && allowedTones.has(toneCandidate)
                ? toneCandidate
                : fallbackTones[idx % fallbackTones.length];
            return {
              id: `ai-insight-${idx + 1}`,
              title:
                typeof item?.title === 'string' && item.title.trim()
                  ? item.title.trim()
                  : 'Mood Pattern Reflection',
              observation:
                typeof item?.observation === 'string' ? item.observation.trim() : '',
              reflectionPrompt:
                typeof item?.reflectionPrompt === 'string'
                  ? item.reflectionPrompt.trim()
                  : '',
              tone,
            };
          })
          .filter((item) => item.observation.length > 0)
      : [];

    if (!weeklyReflection || beyondInsights.length === 0) {
      throw new GeminiUpstreamError(
        'Gemini returned an incomplete reflection payload. Please try again.',
        502
      );
    }

    return {
      weeklyReflection,
      gentleNextStep,
      beyondInsights,
      generatedAt: new Date().toISOString(),
      model: GEMINI_MODEL,
      entryCountUsed: signals.length,
    };
  } catch (err) {
    if (err instanceof GeminiUpstreamError || err instanceof GeminiConfigurationError) {
      throw err;
    }
    console.error('Gemini API request failed:', err);
    throw mapGeminiError(err);
  }
}
