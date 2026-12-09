import type { User } from 'firebase/auth';
import type {
  JournalEntry,
  JournalTag,
  MoodLevel,
  PersonalizedWeeklyInsights,
  UserRole,
} from '../types/moodmate';

export interface AnonymizedMoodSignal {
  date: string;
  moodRating: MoodLevel;
  tags: JournalTag[];
}

/**
 * Extracts strictly mood ratings, dates, and context tags.
 * Private journal titles, text content, prompts, and small-win notes are never included.
 */
export function extractMoodTagSignals(entries: JournalEntry[]): AnonymizedMoodSignal[] {
  return [...entries]
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
    .slice(0, 60)
    .map((entry) => ({
      date: entry.date,
      moodRating: entry.mood,
      tags: [...entry.tags],
    }));
}

export function buildMoodSignalsSignature(entries: JournalEntry[]): string {
  if (entries.length === 0) return 'empty';
  return extractMoodTagSignals(entries)
    .map((s) => `${s.date}:${s.moodRating}:${[...s.tags].sort().join(',')}`)
    .join('|');
}

export async function fetchPersonalizedAiInsights(
  user: User,
  entries: JournalEntry[],
  role: UserRole
): Promise<PersonalizedWeeklyInsights> {
  const signals = extractMoodTagSignals(entries);
  if (signals.length === 0) {
    throw new Error('Save at least one mood check-in to generate an AI reflection.');
  }

  const idToken = await user.getIdToken();

  let response: Response;
  try {
    response = await fetch('/api/gemini/weekly-insights', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        signals,
        role,
      }),
    });
  } catch {
    throw new Error(
      'Unable to reach the MoodMate AI service. Please check your connection and try again.'
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? ((await response.json()) as Partial<PersonalizedWeeklyInsights> & {
        error?: string;
      })
    : null;

  if (!response.ok) {
    throw new Error(
      payload?.error ||
        `AI reflection request failed (${response.status}). Please try again.`
    );
  }

  if (
    !payload ||
    typeof payload.weeklyReflection !== 'string' ||
    !Array.isArray(payload.beyondInsights)
  ) {
    throw new Error('Received an unexpected response from the MoodMate AI service.');
  }

  return payload as PersonalizedWeeklyInsights;
}
