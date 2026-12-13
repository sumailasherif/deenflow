import { supabase } from './supabase'
import {
  INITIAL_RAMADAN_HABITS,
  INITIAL_GOALS,
  INITIAL_SCHEDULE,
  QURAN_REFLECTIONS,
} from '../data/initialData'
import {
  AiPlanItem,
  ChatMessage,
  DailyGoal,
  QuranReflection,
  RamadanHabit,
  ReflectionTopic,
  ScheduleBlock,
} from '../types'
import { getLocalDateKey, localDateKeyFromTimestamp } from './streak'

export interface ProfileRecord {
  id: string
  display_name: string | null
  focus_areas: string[] | null
}

export async function fetchUserActivityDates(userId: string): Promise<string[] | null> {
  if (!supabase) return []

  const [goalsRes, ramadanRes] = await Promise.all([
    supabase
      .from('daily_goals')
      .select('completed_at')
      .eq('user_id', userId)
      .eq('is_done', true)
      .not('completed_at', 'is', null),
    supabase
      .from('ramadan_logs')
      .select(
        'log_date, pages_read, taraweeh_done, sadaqah_done, dua_before_iftar_done'
      )
      .eq('user_id', userId),
  ])

  if (goalsRes.error || ramadanRes.error) return null

  const dates = new Set<string>()
  for (const goal of goalsRes.data ?? []) {
    const date = localDateKeyFromTimestamp(goal.completed_at)
    if (date) dates.add(date)
  }
  for (const log of ramadanRes.data ?? []) {
    if (
      log.pages_read > 0 ||
      log.taraweeh_done ||
      log.sadaqah_done ||
      log.dua_before_iftar_done
    ) {
      dates.add(log.log_date)
    }
  }

  return [...dates].sort()
}

/** Publicly readable reflections (uses quran_reflections_topic_idx) */
export async function fetchQuranReflections(): Promise<QuranReflection[]> {
  if (!supabase) return QURAN_REFLECTIONS

  const { data, error } = await supabase
    .from('quran_reflections')
    .select('topic, surah_reference, meaning, disclaimer, reflection_body, suggested_goal, suggested_time')
    .order('id', { ascending: true })

  if (error || !data || data.length === 0) {
    return QURAN_REFLECTIONS
  }

  return data.map((row) => ({
    topic: row.topic as ReflectionTopic,
    reference: row.surah_reference,
    meaning: row.meaning,
    disclaimer: row.disclaimer,
    reflection: row.reflection_body,
    suggestedGoal: row.suggested_goal,
    suggestedTime: row.suggested_time ? String(row.suggested_time).slice(0, 5) : '16:30',
  }))
}

export async function upsertUserProfile(
  userId: string,
  displayName: string,
  focusAreas: string[]
): Promise<void> {
  if (!supabase) return
  await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: displayName,
      focus_areas: focusAreas,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  )
}

export async function loadUserWorkspace(userId: string): Promise<{
  profile: ProfileRecord | null
  goals: DailyGoal[]
  scheduleBlocks: ScheduleBlock[]
  pagesReadToday: number
  ramadanHabits: RamadanHabit[] | null
  aiMessages: ChatMessage[] | null
  activityDates: string[] | null
}> {
  if (!supabase) {
    return {
      profile: null,
      goals: INITIAL_GOALS,
      scheduleBlocks: INITIAL_SCHEDULE,
      pagesReadToday: 0,
      ramadanHabits: null,
      aiMessages: null,
      activityDates: [],
    }
  }

  const todayKey = getLocalDateKey()

  // Parallel indexed reads matching our composite indexes
  const [profileRes, goalsRes, scheduleRes, ramadanRes, aiRes, activityDates] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, display_name, focus_areas')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('daily_goals')
      .select('id, title, time_label, is_done, category')
      .eq('user_id', userId)
      .eq('goal_date', todayKey)
      .order('id', { ascending: true }),
    supabase
      .from('schedule_blocks')
      .select('id, block_date, start_time, title, subtitle, category')
      .eq('user_id', userId)
      .order('block_date', { ascending: true })
      .order('start_time', { ascending: true }),
    supabase
      .from('ramadan_logs')
      .select('pages_read, taraweeh_done, sadaqah_done, dua_before_iftar_done')
      .eq('user_id', userId)
      .eq('log_date', todayKey)
      .maybeSingle(),
    supabase
      .from('ai_messages')
      .select('id, role, content, plan_json, added_to_schedule')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(40),
    fetchUserActivityDates(userId),
  ])

  let goals: DailyGoal[] = []
  if (!goalsRes.error && goalsRes.data && goalsRes.data.length > 0) {
    goals = goalsRes.data.map((g) => ({
      id: String(g.id),
      title: g.title,
      timeLabel: g.time_label ?? '',
      done: g.is_done,
      category: g.category as DailyGoal['category'],
    }))
  } else {
    // Seed starter goals for a newly registered user
    const { data: seeded } = await supabase
      .from('daily_goals')
      .insert(
        INITIAL_GOALS.map((g) => ({
          user_id: userId,
          goal_date: todayKey,
          title: g.title,
          time_label: g.timeLabel,
          category: g.category,
          is_done: g.done,
        }))
      )
      .select('id, title, time_label, is_done, category')

    goals =
      seeded?.map((g) => ({
        id: String(g.id),
        title: g.title,
        timeLabel: g.time_label ?? '',
        done: g.is_done,
        category: g.category as DailyGoal['category'],
      })) ?? INITIAL_GOALS
  }

  let scheduleBlocks: ScheduleBlock[] = []
  if (!scheduleRes.error && scheduleRes.data && scheduleRes.data.length > 0) {
    scheduleBlocks = scheduleRes.data.map((b) => ({
      id: String(b.id),
      dayKey: b.block_date,
      time: String(b.start_time).slice(0, 5),
      title: b.title,
      subtitle: b.subtitle ?? '',
      category: b.category as ScheduleBlock['category'],
      status: 'planned',
    }))
  } else {
    const { data: seededBlocks } = await supabase
      .from('schedule_blocks')
      .insert(
        INITIAL_SCHEDULE.map((b) => ({
          user_id: userId,
          block_date: b.dayKey,
          start_time: b.time,
          title: b.title,
          subtitle: b.subtitle,
          category: b.category,
          source: 'manual',
        }))
      )
      .select('id, block_date, start_time, title, subtitle, category')

    scheduleBlocks =
      seededBlocks?.map((b) => ({
        id: String(b.id),
        dayKey: b.block_date,
        time: String(b.start_time).slice(0, 5),
        title: b.title,
        subtitle: b.subtitle ?? '',
        category: b.category as ScheduleBlock['category'],
        status: 'planned',
      })) ?? INITIAL_SCHEDULE
  }

  let pagesReadToday = 0
  let ramadanHabits: RamadanHabit[] | null = null
  if (!ramadanRes.error && ramadanRes.data) {
    pagesReadToday = ramadanRes.data.pages_read
    const persistedHabitState: Record<string, boolean> = {
      'ram-taraweeh': ramadanRes.data.taraweeh_done,
      'ram-sadaqah': ramadanRes.data.sadaqah_done,
      'ram-dua': ramadanRes.data.dua_before_iftar_done,
    }
    ramadanHabits = INITIAL_RAMADAN_HABITS.map((habit) => ({
      ...habit,
      done: persistedHabitState[habit.id] ?? habit.done,
    }))
  }

  let aiMessages: ChatMessage[] | null = null
  if (!aiRes.error && aiRes.data && aiRes.data.length > 0) {
    aiMessages = aiRes.data.map((m) => ({
      id: `db-${m.id}`,
      role: m.role as 'user' | 'assistant',
      text: m.content,
      plan: Array.isArray(m.plan_json) ? (m.plan_json as AiPlanItem[]) : undefined,
      addedToSchedule: Boolean(m.added_to_schedule),
    }))
  }

  return {
    profile: (profileRes.data as ProfileRecord | null) ?? null,
    goals,
    scheduleBlocks,
    pagesReadToday,
    ramadanHabits,
    aiMessages,
    activityDates,
  }
}

export async function updateGoalDoneInDb(goalId: string, isDone: boolean): Promise<void> {
  if (!supabase) return
  const numericId = Number(goalId)
  if (Number.isNaN(numericId)) return
  await supabase
    .from('daily_goals')
    .update({
      is_done: isDone,
      completed_at: isDone ? new Date().toISOString() : null,
    })
    .eq('id', numericId)
}

export async function insertDailyGoalInDb(
  userId: string,
  goal: Omit<DailyGoal, 'id'>
): Promise<DailyGoal | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('daily_goals')
    .insert({
      user_id: userId,
      goal_date: getLocalDateKey(),
      title: goal.title,
      time_label: goal.timeLabel,
      category: goal.category,
      is_done: goal.done,
    })
    .select('id, title, time_label, is_done, category')
    .single()

  if (error || !data) return null
  return {
    id: String(data.id),
    title: data.title,
    timeLabel: data.time_label ?? '',
    done: data.is_done,
    category: data.category as DailyGoal['category'],
  }
}

export async function insertScheduleBlocksInDb(
  userId: string,
  blocks: Omit<ScheduleBlock, 'id'>[],
  source: 'manual' | 'ai' | 'reflection' = 'ai'
): Promise<ScheduleBlock[] | null> {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('schedule_blocks')
    .insert(
      blocks.map((b) => ({
        user_id: userId,
        block_date: b.dayKey,
        start_time: b.time,
        title: b.title,
        subtitle: b.subtitle,
        category: b.category,
        source,
      }))
    )
    .select('id, block_date, start_time, title, subtitle, category')

  if (error || !data) return null
  return data.map((b) => ({
    id: String(b.id),
    dayKey: b.block_date,
    time: String(b.start_time).slice(0, 5),
    title: b.title,
    subtitle: b.subtitle ?? '',
    category: b.category as ScheduleBlock['category'],
    status: 'planned',
  }))
}

export async function updateScheduleBlockTimeInDb(
  blockId: string,
  time: string
): Promise<boolean> {
  if (!supabase) return false
  const numericId = Number(blockId)
  if (!Number.isInteger(numericId) || numericId <= 0) return false
  const { error } = await supabase
    .from('schedule_blocks')
    .update({ start_time: time })
    .eq('id', numericId)
  return !error
}

export async function syncRamadanLogInDb(
  userId: string,
  pagesRead: number,
  habits: RamadanHabit[]
): Promise<void> {
  if (!supabase) return
  const taraweeh = habits.find((h) => h.id === 'ram-taraweeh')?.done ?? false
  const sadaqah = habits.find((h) => h.id === 'ram-sadaqah')?.done ?? false
  const dua = habits.find((h) => h.id === 'ram-dua')?.done ?? false

  await supabase.from('ramadan_logs').upsert(
    {
      user_id: userId,
      ramadan_day: 12,
      log_date: getLocalDateKey(),
      juz_completed: 12,
      pages_read: pagesRead,
      daily_page_goal: 20,
      taraweeh_done: taraweeh,
      sadaqah_done: sadaqah,
      dua_before_iftar_done: dua,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,log_date' }
  )
}
