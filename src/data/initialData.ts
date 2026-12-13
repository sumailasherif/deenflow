import {
  ChatMessage,
  CircleFriend,
  DailyGoal,
  DayOption,
  QuranReflection,
  RamadanHabit,
  ScheduleBlock,
} from '../types'
import { getLocalDateKey } from '../lib/streak'

export const WEEK_DAYS: DayOption[] = [
  { key: '2026-12-07', dow: 'Mon', dateNum: 7, fullDate: 'Monday, 7 December' },
  { key: '2026-12-08', dow: 'Tue', dateNum: 8, fullDate: 'Tuesday, 8 December' },
  { key: '2026-12-09', dow: 'Wed', dateNum: 9, fullDate: 'Wednesday, 9 December' },
  { key: '2026-12-10', dow: 'Thu', dateNum: 10, fullDate: 'Thursday, 10 December' },
  { key: '2026-12-11', dow: 'Fri', dateNum: 11, fullDate: 'Friday, 11 December' },
  { key: '2026-12-12', dow: 'Sat', dateNum: 12, fullDate: 'Saturday, 12 December' },
  { key: '2026-12-13', dow: 'Sun', dateNum: 13, fullDate: 'Sunday, 13 December' },
]

export const DEFAULT_DAY_KEY = getLocalDateKey()

export const DAILY_PRAYER_TIMES = [
  { name: 'Fajr', time: '05:10', state: 'done' as const },
  { name: 'Dhuhr', time: '12:30', state: 'done' as const },
  { name: 'Asr', time: '15:42', state: 'next' as const },
  { name: 'Maghrib', time: '18:14', state: 'upcoming' as const },
  { name: 'Isha', time: '19:40', state: 'upcoming' as const },
]

export const INITIAL_GOALS: DailyGoal[] = [
  {
    id: 'goal-fajr',
    title: 'Fajr on time',
    timeLabel: '05:10',
    done: true,
    category: 'prayer',
  },
  {
    id: 'goal-quran',
    title: 'Read 2 pages of Quran',
    timeLabel: 'Done',
    done: true,
    category: 'quran',
  },
  {
    id: 'goal-dhuhr',
    title: 'Dhuhr on time',
    timeLabel: '12:30',
    done: true,
    category: 'prayer',
  },
  {
    id: 'goal-study',
    title: 'Study: Linear Algebra · 1h',
    timeLabel: '16:30',
    done: false,
    category: 'study',
  },
  {
    id: 'goal-adhkar',
    title: 'Evening adhkar',
    timeLabel: '20:30',
    done: false,
    category: 'adhkar',
  },
]

export const INITIAL_SCHEDULE: ScheduleBlock[] = [
  {
    id: 'sch-1',
    dayKey: '2026-12-12',
    time: '05:10',
    title: 'Fajr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-2',
    dayKey: '2026-12-12',
    time: '05:30',
    title: 'Quran reading',
    subtitle: '15 min',
    category: 'study',
  },
  {
    id: 'sch-3',
    dayKey: '2026-12-12',
    time: '08:00',
    title: 'Lectures',
    subtitle: '3 hours · Study',
    category: 'study',
  },
  {
    id: 'sch-4',
    dayKey: '2026-12-12',
    time: '12:30',
    title: 'Dhuhr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-5',
    dayKey: '2026-12-12',
    time: '14:00',
    title: 'Project work',
    subtitle: '2 hours · Work',
    category: 'work',
  },
  {
    id: 'sch-6',
    dayKey: '2026-12-12',
    time: '15:42',
    title: 'Asr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  // Sample blocks for Sunday so switching days feels alive
  {
    id: 'sch-sun-1',
    dayKey: '2026-12-13',
    time: '05:12',
    title: 'Fajr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-sun-2',
    dayKey: '2026-12-13',
    time: '05:40',
    title: 'Surah Al-Mulk review',
    subtitle: '20 min · Quran',
    category: 'study',
  },
  {
    id: 'sch-sun-3',
    dayKey: '2026-12-13',
    time: '10:00',
    title: 'Weekly planning & reset',
    subtitle: '1 hour · Study',
    category: 'study',
  },
  {
    id: 'sch-sun-4',
    dayKey: '2026-12-13',
    time: '12:31',
    title: 'Dhuhr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-sun-5',
    dayKey: '2026-12-13',
    time: '15:46',
    title: 'Asr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  // Sample blocks for Friday
  {
    id: 'sch-fri-1',
    dayKey: '2026-12-11',
    time: '05:09',
    title: 'Fajr',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-fri-2',
    dayKey: '2026-12-11',
    time: '05:30',
    title: 'Surah Al-Kahf',
    subtitle: '30 min · Quran',
    category: 'study',
  },
  {
    id: 'sch-fri-3',
    dayKey: '2026-12-11',
    time: '12:25',
    title: 'Jumuah Prayer',
    subtitle: 'Prayer',
    category: 'prayer',
  },
  {
    id: 'sch-fri-4',
    dayKey: '2026-12-11',
    time: '14:30',
    title: 'Deep work sprint',
    subtitle: '90 min · Work',
    category: 'work',
  },
]

export const INITIAL_AI_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-user-1',
    role: 'user',
    text: 'I have exams next week and still want to finish Surah Al-Kahf by Friday.',
  },
  {
    id: 'msg-ai-1',
    role: 'assistant',
    text: "Let's keep it realistic. Here's a light plan built around your prayer times:",
    plan: [
      {
        id: 'p-1',
        slot: 'After Fajr',
        task: 'Al-Kahf · about 3 pages',
        time: '05:35',
        durationLabel: '20 min · Quran',
        category: 'study',
      },
      {
        id: 'p-2',
        slot: '9:00 – 12:00',
        task: 'Exam revision',
        time: '09:00',
        durationLabel: '3 hours · Study',
        category: 'study',
      },
      {
        id: 'p-3',
        slot: 'After Asr',
        task: 'Practice questions',
        time: '16:15',
        durationLabel: '45 min · Study',
        category: 'study',
      },
      {
        id: 'p-4',
        slot: 'After Isha',
        task: '10 min review & rest',
        time: '20:15',
        durationLabel: '10 min · Study',
        category: 'study',
      },
    ],
  },
]

export const QURAN_REFLECTIONS: QuranReflection[] = [
  {
    topic: 'Discipline',
    reference: 'SURAH AL-INSHIRAH · 94:7–8',
    meaning:
      'So when you have finished your duties, stand up for worship, and to your Lord direct your longing.',
    disclaimer: 'Paraphrased meaning · check a trusted translation and tafsir',
    reflection:
      'True discipline is purposeful transition. Finish one responsibility with ihsan, then move intentionally to the next without drifting.',
    suggestedGoal:
      'Close all extra tabs and work on one priority task for 45 minutes right after Dhuhr.',
    suggestedTime: '13:00',
  },
  {
    topic: 'Patience',
    reference: 'SURAH AL-BAQARAH · 2:153',
    meaning:
      'Seek help through patience and prayer. Allah is with those who are patient.',
    disclaimer: 'Paraphrased meaning · check a trusted translation and tafsir',
    reflection:
      "When your day feels heavy, don't rush past the pause. Pray, breathe, then take the next small step.",
    suggestedGoal:
      'Take 2 quiet minutes before each study block to pause and make dua.',
    suggestedTime: '16:25',
  },
  {
    topic: 'Gratitude',
    reference: 'SURAH IBRAHIM · 14:7',
    meaning:
      'If you are grateful, I will surely increase you; gratitude anchors the heart in abundance.',
    disclaimer: 'Paraphrased meaning · check a trusted translation and tafsir',
    reflection:
      'Noticing barakah in small wins shifts productivity from anxious striving to steady, peaceful effort.',
    suggestedGoal:
      'Write down 3 blessings and 1 completed effort after Maghrib prayer.',
    suggestedTime: '19:00',
  },
  {
    topic: 'Time',
    reference: 'SURAH AL-ASR · 103:1–3',
    meaning:
      'By time, humanity is in loss — except those who have faith, do righteous deeds, and advise one another to truth and patience.',
    disclaimer: 'Paraphrased meaning · check a trusted translation and tafsir',
    reflection:
      'Time is your most finite trust. Anchor your hours around the five prayers so the important never gets crowded out by the urgent.',
    suggestedGoal:
      'Protect 15 distraction-free minutes before Fajr or Maghrib to plan tomorrow.',
    suggestedTime: '18:15',
  },
]

export const INITIAL_RAMADAN_HABITS: RamadanHabit[] = [
  {
    id: 'ram-taraweeh',
    title: 'Pray Taraweeh',
    timeLabel: 'After Isha',
    done: false,
  },
  {
    id: 'ram-sadaqah',
    title: 'Give sadaqah',
    timeLabel: 'Any time',
    done: false,
  },
  {
    id: 'ram-dua',
    title: 'Make dua before iftar',
    timeLabel: 'Before Maghrib',
    done: false,
  },
]

export const INITIAL_CIRCLE_FRIENDS: CircleFriend[] = [
  {
    id: 'fr-1',
    name: 'Maryam K.',
    initials: 'MK',
    streakDays: 24,
    productivityStreak: 16,
    versesToday: 18,
    hasanat: 14200,
    focusHoursWeek: 18.5,
    goalsCompletedWeek: 31,
  },
  {
    id: 'fr-you',
    name: 'You',
    initials: 'YO',
    streakDays: 12,
    productivityStreak: 9,
    versesToday: 10,
    hasanat: 8400,
    focusHoursWeek: 14.0,
    goalsCompletedWeek: 24,
    isYou: true,
  },
  {
    id: 'fr-2',
    name: 'Yusuf A.',
    initials: 'YA',
    streakDays: 15,
    productivityStreak: 14,
    versesToday: 12,
    hasanat: 9800,
    focusHoursWeek: 16.2,
    goalsCompletedWeek: 27,
  },
  {
    id: 'fr-3',
    name: 'Bilal H.',
    initials: 'BH',
    streakDays: 8,
    productivityStreak: 11,
    versesToday: 6,
    hasanat: 5100,
    focusHoursWeek: 12.5,
    goalsCompletedWeek: 21,
  },
]

export const COMMUNITY_PEERS: CircleFriend[] = [
  {
    id: 'cm-1',
    name: 'Zainab R.',
    initials: 'ZR',
    streakDays: 42,
    productivityStreak: 31,
    versesToday: 28,
    hasanat: 26400,
    focusHoursWeek: 24.0,
    goalsCompletedWeek: 39,
  },
  {
    id: 'cm-2',
    name: 'Omar F.',
    initials: 'OF',
    streakDays: 30,
    productivityStreak: 22,
    versesToday: 20,
    hasanat: 19800,
    focusHoursWeek: 21.5,
    goalsCompletedWeek: 35,
  },
  {
    id: 'cm-3',
    name: 'Hana M.',
    initials: 'HM',
    streakDays: 19,
    productivityStreak: 18,
    versesToday: 15,
    hasanat: 15600,
    focusHoursWeek: 19.0,
    goalsCompletedWeek: 32,
  },
]
