import {
  JournalTag,
  MoodDefinition,
  MoodLevel,
  PrivacyPreferences,
  UserProfile,
} from '../types/moodmate';

export const GENERATED_IMAGES = {
  heroStillLife: '/src/assets/images/hero_journal_still_life_1796797215408.jpg',
  geometricSculpture: '/src/assets/images/geometric_mood_sculpture_1796797215676.jpg',
  readingSanctuary: '/src/assets/images/quiet_reading_sanctuary_1796797216430.jpg',
} as const;

export const JOURNAL_TAGS: JournalTag[] = [
  'Study',
  'Exam',
  'Work',
  'Family',
  'Friends',
  'Health',
  'Relaxation',
];

export const MOOD_DEFINITIONS: Record<MoodLevel, MoodDefinition> = {
  1: {
    level: 1,
    label: 'Heavy',
    shortLabel: 'Heavy',
    description: 'Low energy, overwhelmed, or needing extra quiet.',
    accentHex: '#3A4766',
    softBgClass: 'bg-[#EBEEF5]',
    textClass: 'text-[#202C46]',
    borderClass: 'border-[#B6C0D4]',
  },
  2: {
    level: 2,
    label: 'Drained',
    shortLabel: 'Drained',
    description: 'Stretched thin, restless, or slightly off balance.',
    accentHex: '#75649D',
    softBgClass: 'bg-[#E9E3F5]',
    textClass: 'text-[#4E3F73]',
    borderClass: 'border-[#C6B9E3]',
  },
  3: {
    level: 3,
    label: 'Steady',
    shortLabel: 'Steady',
    description: 'Neutral footing — neither rushed nor weighed down.',
    accentHex: '#B9843E',
    softBgClass: 'bg-[#FAF1E4]',
    textClass: 'text-[#7C5522]',
    borderClass: 'border-[#E0C7A1]',
  },
  4: {
    level: 4,
    label: 'Clear',
    shortLabel: 'Clear',
    description: 'Focused, grounded, and able to move through the day.',
    accentHex: '#238783',
    softBgClass: 'bg-[#E4F3F2]',
    textClass: 'text-[#1A6A67]',
    borderClass: 'border-[#9AD0CE]',
  },
  5: {
    level: 5,
    label: 'Energised',
    shortLabel: 'Energised',
    description: 'Warm clarity, strong momentum, and genuine ease.',
    accentHex: '#DF7D65',
    softBgClass: 'bg-[#FCEEE9]',
    textClass: 'text-[#A34A34]',
    borderClass: 'border-[#E99A85]',
  },
};

export const REFLECTION_PROMPTS: string[] = [
  'What took the most mental bandwidth today, and what gave a little of it back?',
  'If you could hand off one lingering worry before tomorrow morning, what would it be?',
  'Which small routine—a walk, a meal, or a quiet conversation—helped ground your day?',
  'What felt unexpectedly manageable today compared to how you anticipated it?',
  'Where did you notice your focus peak, and what conditions made that possible?',
  'What is one boundary or pause that would make tomorrow feel steadier?',
];

export function getLocalDateKey(daysAgo = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatLongDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getGreetingByHour(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const EMPTY_USER_PROFILE: UserProfile = {
  name: 'MoodMate Member',
  email: '',
  role: 'Both',
  isAuthenticated: false,
  isDemoAccount: false,
  createdAt: '',
};

export const DEFAULT_PREFERENCES: PrivacyPreferences = {
  reminderEnabled: true,
  reminderTime: '20:30',
  weeklyDigestEnabled: true,
  showPromptsOnDashboard: true,
};
