import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { MOOD_DEFINITIONS } from '../data/demoStore';
import {
  JournalEntry,
  JournalTag,
  MoodLevel,
  PrivacyPreferences,
  SmallWin,
} from '../types/moodmate';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const VALID_TAGS = new Set<JournalTag>([
  'Study',
  'Exam',
  'Work',
  'Family',
  'Friends',
  'Health',
  'Relaxation',
]);

export interface SaveJournalEntryInput {
  id?: string;
  date: string;
  mood: MoodLevel;
  tags: JournalTag[];
  title: string;
  content: string;
  promptUsed?: string;
  smallWin?: string;
}

function toIsoString(value: unknown, fallback?: string): string {
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return fallback ?? new Date().toISOString();
}

function normalizeMoodLevel(rawRating: unknown, rawMood: unknown): MoodLevel {
  const num = Number(rawRating);
  if (num >= 1 && num <= 5) {
    return Math.round(num) as MoodLevel;
  }
  if (typeof rawMood === 'string') {
    const matched = (Object.values(MOOD_DEFINITIONS) as Array<{
      level: MoodLevel;
      label: string;
    }>).find((def) => def.label.toLowerCase() === rawMood.trim().toLowerCase());
    if (matched) return matched.level;
  }
  return 3;
}

function normalizeTags(rawTags: unknown): JournalTag[] {
  if (!Array.isArray(rawTags)) return [];
  return rawTags.filter(
    (t): t is JournalTag => typeof t === 'string' && VALID_TAGS.has(t as JournalTag)
  );
}

function mapEntryDocument(id: string, data: Record<string, unknown>): JournalEntry {
  const createdAt = toIsoString(data.createdAt);
  const updatedAt = toIsoString(data.updatedAt, createdAt);
  const mood = normalizeMoodLevel(data.moodRating ?? data.mood, data.mood);
  const dateFromDoc =
    typeof data.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)
      ? data.date
      : createdAt.slice(0, 10);
  const content =
    typeof data.journalText === 'string'
      ? data.journalText
      : typeof data.content === 'string'
        ? data.content
        : '';
  const title =
    typeof data.title === 'string' && data.title.trim()
      ? data.title
      : `${MOOD_DEFINITIONS[mood].label} check-in`;
  const promptUsed =
    typeof data.promptUsed === 'string' && data.promptUsed.trim()
      ? data.promptUsed
      : undefined;
  const smallWin =
    typeof data.smallWin === 'string' && data.smallWin.trim()
      ? data.smallWin.trim()
      : '';

  return {
    id,
    date: dateFromDoc,
    createdAt,
    updatedAt,
    mood,
    tags: normalizeTags(data.tags),
    title,
    content,
    promptUsed,
    smallWin,
  };
}

export function getJournalErrorMessage(
  error: unknown,
  fallback = 'Could not sync with Cloud Firestore right now. Please try again.'
): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (
    message.includes('permission-denied') ||
    message.includes('Missing or insufficient permissions')
  ) {
    return 'Permission denied while accessing your Firestore journal. Check your Firestore security rules for users/{userId}/entries.';
  }
  if (
    message.includes('unavailable') ||
    message.includes('offline') ||
    message.includes('network')
  ) {
    return 'Unable to reach Cloud Firestore. Please check your internet connection and try again.';
  }
  return fallback;
}

export function subscribeToUserEntries(
  userId: string,
  onData: (entries: JournalEntry[]) => void,
  onError: (error: Error) => void
): () => void {
  const entriesPath = `users/${userId}/entries`;
  const entriesCol = collection(db, 'users', userId, 'entries');

  return onSnapshot(
    entriesCol,
    (snapshot) => {
      const items = snapshot.docs
        .map((docSnap) =>
          mapEntryDocument(docSnap.id, docSnap.data() as Record<string, unknown>)
        )
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
        );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, entriesPath);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error
            ? wrapped
            : new Error('Failed to load journal entries from Firestore.')
        );
      }
    }
  );
}

export function subscribeToUserSmallWins(
  userId: string,
  onData: (wins: SmallWin[]) => void,
  onError: (error: Error) => void
): () => void {
  const userPath = `users/${userId}`;
  const userRef = doc(db, 'users', userId);

  return onSnapshot(
    userRef,
    (snapshot) => {
      const rootData = snapshot.data() as
        | { smallWinsByDate?: Record<string, unknown> }
        | undefined;
      const rawMap =
        rootData?.smallWinsByDate && typeof rootData.smallWinsByDate === 'object'
          ? rootData.smallWinsByDate
          : {};

      const items: SmallWin[] = Object.entries(rawMap)
        .map(([dateKey, rawEntry]) => {
          const data =
            rawEntry && typeof rawEntry === 'object'
              ? (rawEntry as Record<string, unknown>)
              : {};
          const createdAt = toIsoString(data.createdAt);
          const updatedAt = toIsoString(data.updatedAt, createdAt);
          return {
            id: dateKey,
            date: /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : '',
            text: typeof data.text === 'string' ? data.text : '',
            createdAt,
            updatedAt,
          };
        })
        .filter((w) => w.date.length > 0 && w.text.trim().length > 0)
        .sort((a, b) => b.date.localeCompare(a.date));

      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error
            ? wrapped
            : new Error('Failed to load small wins from Firestore.')
        );
      }
    }
  );
}

export async function createFirestoreEntry(
  userId: string,
  input: SaveJournalEntryInput
): Promise<JournalEntry> {
  const entriesPath = `users/${userId}/entries`;
  const now = new Date().toISOString();
  const moodLabel = MOOD_DEFINITIONS[input.mood].label;
  const cleanWin = input.smallWin?.trim() ?? '';

  const payload = {
    moodRating: input.mood,
    mood: moodLabel,
    tags: input.tags,
    journalText: input.content,
    title: input.title,
    date: input.date,
    promptUsed: input.promptUsed ?? null,
    smallWin: cleanWin,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const ref = await addDoc(collection(db, 'users', userId, 'entries'), payload);
    return {
      id: ref.id,
      date: input.date,
      createdAt: now,
      updatedAt: now,
      mood: input.mood,
      tags: input.tags,
      title: input.title,
      content: input.content,
      promptUsed: input.promptUsed,
      smallWin: cleanWin,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, entriesPath);
  }
}

export async function updateFirestoreEntry(
  userId: string,
  entryId: string,
  input: Partial<{
    date: string;
    mood: MoodLevel;
    tags: JournalTag[];
    title: string;
    content: string;
    promptUsed?: string;
    smallWin?: string;
  }>
): Promise<void> {
  const entryPath = `users/${userId}/entries/${entryId}`;
  const now = new Date().toISOString();
  const updates: Record<string, unknown> = {
    updatedAt: now,
  };

  if (input.date !== undefined) updates.date = input.date;
  if (input.mood !== undefined) {
    updates.moodRating = input.mood;
    updates.mood = MOOD_DEFINITIONS[input.mood].label;
  }
  if (input.tags !== undefined) updates.tags = input.tags;
  if (input.title !== undefined) updates.title = input.title;
  if (input.content !== undefined) updates.journalText = input.content;
  if (input.promptUsed !== undefined) updates.promptUsed = input.promptUsed ?? null;
  if (input.smallWin !== undefined) updates.smallWin = input.smallWin.trim();

  try {
    await updateDoc(doc(db, 'users', userId, 'entries', entryId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, entryPath);
  }
}

export async function deleteFirestoreEntry(
  userId: string,
  entryId: string
): Promise<void> {
  const entryPath = `users/${userId}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, entryPath);
  }
}

export async function upsertStandaloneSmallWin(
  userId: string,
  date: string,
  text: string,
  existingCreatedAt?: string
): Promise<void> {
  const userPath = `users/${userId}`;
  const now = new Date().toISOString();
  try {
    await setDoc(
      doc(db, 'users', userId),
      {
        smallWinsByDate: {
          [date]: {
            date,
            text: text.trim(),
            createdAt: existingCreatedAt ?? now,
            updatedAt: now,
          },
        },
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function deleteStandaloneSmallWin(
  userId: string,
  winId: string
): Promise<void> {
  const userPath = `users/${userId}`;
  try {
    await setDoc(
      doc(db, 'users', userId),
      {
        smallWinsByDate: {
          [winId]: deleteField(),
        },
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function deleteAllUserJournalData(userId: string): Promise<void> {
  const entriesPath = `users/${userId}/entries`;
  try {
    const entriesSnap = await getDocs(collection(db, 'users', userId, 'entries'));
    const docsToDelete = entriesSnap.docs;
    const chunkSize = 400;
    for (let i = 0; i < docsToDelete.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const docSnap of docsToDelete.slice(i, i + chunkSize)) {
        batch.delete(docSnap.ref);
      }
      await batch.commit();
    }
    await setDoc(
      doc(db, 'users', userId),
      { smallWinsByDate: deleteField() },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, entriesPath);
  }
}

export async function saveUserWorkspaceSettings(
  userId: string,
  data: {
    preferences?: PrivacyPreferences;
    weeklyTakeaway?: string;
  }
): Promise<void> {
  const userPath = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}
