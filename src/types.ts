export type ScreenId = 'welcome' | 'home' | 'schedule' | 'reflect' | 'ramadan'

export type NavTab = 'home' | 'schedule' | 'reflect' | 'ramadan'

export interface DailyGoal {
  id: string
  title: string
  timeLabel: string
  done: boolean
  category: 'prayer' | 'quran' | 'study' | 'work' | 'adhkar'
}

export type ScheduleCategory = 'prayer' | 'study' | 'work'
export type ScheduleBlockStatus = 'planned' | 'completed' | 'skipped'

export interface ScheduleBlock {
  id: string
  dayKey: string // e.g. '2026-12-12'
  time: string // e.g. '05:10'
  title: string
  subtitle: string
  category: ScheduleCategory
  status?: ScheduleBlockStatus
}

export interface DayOption {
  key: string
  dow: string
  dateNum: number
  fullDate: string
}

export interface AiPlanItem {
  id: string
  slot: string
  task: string
  time: string
  durationLabel: string
  category: ScheduleCategory
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  plan?: AiPlanItem[]
  notice?: string
  addedToSchedule?: boolean
  isLighterVersion?: boolean
  rebalancesBlockIds?: string[]
}

export type ReflectionTopic = 'Discipline' | 'Patience' | 'Gratitude' | 'Time'

export interface QuranReflection {
  topic: ReflectionTopic
  reference: string
  meaning: string
  disclaimer: string
  reflection: string
  suggestedGoal: string
  suggestedTime: string
}

export interface RamadanHabit {
  id: string
  title: string
  timeLabel: string
  done: boolean
}

export interface CircleFriend {
  id: string
  name: string
  initials: string
  streakDays: number
  productivityStreak: number
  versesToday: number
  hasanat: number
  focusHoursWeek: number
  goalsCompletedWeek: number
  isYou?: boolean
}
