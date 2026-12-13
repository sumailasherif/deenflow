import { supabase } from './supabase'
import type { AiPlanItem, DailyGoal, ReflectionTopic, ScheduleBlock } from '../types'

export interface AiPlanApiResponse {
  text: string
  plan: AiPlanItem[]
  source: 'live' | 'fallback'
  model?: string
  notice?: string
  persisted?: boolean
}

export interface LiveQuranVerse {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  source: 'quran-foundation-oauth' | 'quran-com-public' | 'curated-fallback'
  attribution: string
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (!supabase) return headers
  try {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  } catch {
    // Guest mode / session unavailable
  }
  return headers
}

export async function requestAiPlan(params: {
  prompt: string
  mode?: 'plan' | 'lighter'
  userName?: string
  focusAreas?: string[]
  goals?: DailyGoal[]
  schedule?: ScheduleBlock[]
  previousPlan?: AiPlanItem[]
}): Promise<AiPlanApiResponse> {
  const headers = await getAuthHeaders()
  const response = await fetch('/api/ai/plan', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      prompt: params.prompt,
      mode: params.mode ?? 'plan',
      context: {
        userName: params.userName,
        focusAreas: params.focusAreas,
        goals: params.goals?.map((g) => ({
          title: g.title,
          timeLabel: g.timeLabel,
          done: g.done,
        })),
        schedule: params.schedule?.map((b) => ({
          time: b.time,
          title: b.title,
          category: b.category,
        })),
        previousPlan: params.previousPlan,
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`AI planning request failed (${response.status})`)
  }

  return (await response.json()) as AiPlanApiResponse
}

export const TOPIC_VERSE_KEYS: Record<ReflectionTopic, string> = {
  Discipline: '94:7',
  Patience: '2:153',
  Gratitude: '14:7',
  Time: '103:1',
}

export async function fetchLiveQuranVerse(verseKey: string): Promise<LiveQuranVerse | null> {
  try {
    const response = await fetch(
      `/api/quran/verse?key=${encodeURIComponent(verseKey)}&translation=20`
    )
    if (!response.ok) return null
    const data = (await response.json()) as { verse?: LiveQuranVerse }
    return data.verse ?? null
  } catch {
    return null
  }
}

export async function sendDeenFlowTransactionalEmail(payload: {
  template: 'welcome' | 'daily_plan_summary' | 'reflection_note'
  userName?: string
  summaryLines?: string[]
  reflectionReference?: string
  reflectionGoal?: string
}): Promise<{ ok: boolean; error?: string }> {
  const headers = await getAuthHeaders()
  const response = await fetch('/api/email/send', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string }
  return { ok: response.ok && Boolean(data.ok), error: data.error }
}
