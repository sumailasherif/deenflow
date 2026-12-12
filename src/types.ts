export type TabId = 'today' | 'schedule' | 'reflect' | 'ai' | 'ramadan';

export type PrayerAnchor =
  | 'Suhoor'
  | 'Fajr'
  | 'Dhuhr'
  | 'Asr'
  | 'Maghrib'
  | 'Isha'
  | 'Taraweeh';

export type TaskCategory = 'spiritual' | 'study' | 'work' | 'personal';

export interface PrayerTime {
  id: 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
  time: string; // 24h HH:MM
  label: string;
  arabic: string;
}

export interface FlowTask {
  id: string;
  title: string;
  anchor: PrayerAnchor;
  category: TaskCategory;
  durationMins: number;
  completed: boolean;
  fromReflection?: string;
  ramadanOnly?: boolean;
}

export type ReflectionTopic =
  | 'All'
  | 'Time Management'
  | 'Discipline'
  | 'Patience'
  | 'Gratitude'
  | 'Excellence'
  | 'Trust';

export interface QuranReflection {
  id: string;
  topic: Exclude<ReflectionTopic, 'All'>;
  surahName: string;
  reference: string;
  arabic: string;
  translation: string;
  source: string;
  insight: string;
  suggestedGoal: string;
  suggestedAnchor: PrayerAnchor;
  suggestedCategory: TaskCategory;
}

export interface SavedJournalEntry {
  id: string;
  reflectionId: string;
  reference: string;
  note: string;
  goalTitle: string;
  createdAt: string;
}

export interface AiSuggestedTask {
  title: string;
  anchor: PrayerAnchor;
  category: TaskCategory;
  durationMins: number;
}

export interface AiMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
  encouragement?: string;
  suggestedTasks?: AiSuggestedTask[];
}

export interface RamadanHabit {
  id: string;
  title: string;
  subtitle: string;
  completed: boolean;
}
