export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export type JournalTag =
  | 'Study'
  | 'Exam'
  | 'Work'
  | 'Family'
  | 'Friends'
  | 'Health'
  | 'Relaxation';

export type UserRole = 'Student' | 'Working Adult' | 'Both';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'checkin'
  | 'journal'
  | 'trends'
  | 'beyond'
  | 'privacy';

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD local date
  createdAt: string;
  updatedAt: string;
  mood: MoodLevel;
  tags: JournalTag[];
  title: string;
  content: string;
  promptUsed?: string;
  smallWin?: string;
}

export interface SmallWin {
  id: string;
  date: string; // YYYY-MM-DD local date (one accomplishment per day)
  text: string;
  createdAt: string;
  updatedAt: string;
  sourceEntryId?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: UserRole;
  isAuthenticated: boolean;
  isDemoAccount: boolean;
  createdAt: string;
}

export interface PrivacyPreferences {
  reminderEnabled: boolean;
  reminderTime: string;
  weeklyDigestEnabled: boolean;
  showPromptsOnDashboard: boolean;
}

export interface MoodMateState {
  profile: UserProfile;
  preferences: PrivacyPreferences;
  entries: JournalEntry[];
  smallWins: SmallWin[];
  weeklyTakeaway: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning';
}

export interface MoodDefinition {
  level: MoodLevel;
  label: string;
  shortLabel: string;
  description: string;
  accentHex: string;
  softBgClass: string;
  textClass: string;
  borderClass: string;
}

export type AiInsightTone = 'teal' | 'lavender' | 'coral' | 'navy';

export interface BeyondMoodAiInsight {
  id: string;
  title: string;
  observation: string;
  reflectionPrompt: string;
  tone: AiInsightTone;
}

export interface PersonalizedWeeklyInsights {
  weeklyReflection: string;
  gentleNextStep: string;
  beyondInsights: BeyondMoodAiInsight[];
  generatedAt: string;
  model: string;
  entryCountUsed: number;
}
