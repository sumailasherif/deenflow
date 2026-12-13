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

export interface LiveQuranTafsir {
  sourceName: string
  heading?: string
  snippet: string
  fullText: string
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
  tafsir?: LiveQuranTafsir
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
          status: b.status ?? 'planned',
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

export async function fetchLiveQuranVerse(
  verseKey: string,
  translationId = '20'
): Promise<LiveQuranVerse | null> {
  try {
    const response = await fetch(
      `/api/quran/verse?key=${encodeURIComponent(verseKey)}&translation=${encodeURIComponent(translationId)}`
    )
    if (!response.ok) return null
    const data = (await response.json()) as { verse?: LiveQuranVerse }
    return data.verse ?? null
  } catch {
    return null
  }
}

export interface QafPageRef {
  vol?: string
  page?: string | number
}

export interface QafBookInfo {
  id?: string
  title?: string
  titleArabic?: string
}

export interface QafAuthorInfo {
  id?: string
  name?: string
  nameArabic?: string
}

export interface QafPassage {
  id: string
  title?: string
  text: string
  englishText?: string
  englishSnippet?: string
  url?: string
  turathUrl?: string
  pages: QafPageRef[]
  book?: QafBookInfo
  author?: QafAuthorInfo
  sequenceNumber?: number
}

export type QafErrorCode = 'unconfigured' | 'rate_limited' | 'bad_request' | 'not_found' | 'error'

export type QafSearchOutcome =
  | { ok: true; results: QafPassage[] }
  | { ok: false; status: number; code: QafErrorCode; error: string }

export type QafPassageContextOutcome =
  | { ok: true; passage: QafPassage; before: QafPassage[]; after: QafPassage[] }
  | { ok: false; status: number; code: QafErrorCode; error: string }

export const TOPIC_QAF_QUERIES: Record<ReflectionTopic, { label: string; query: string }> = {
  Discipline: {
    label: 'Tafsir on Surah Al-Inshirah 94:7–8',
    query: 'فإذا فرغت فانصب وإلى ربك فارغب',
  },
  Patience: {
    label: 'Tafsir on Surah Al-Baqarah 2:153',
    query: 'استعينوا بالصبر والصلاة إن الله مع الصابرين',
  },
  Gratitude: {
    label: 'Tafsir on Surah Ibrahim 14:7',
    query: 'لئن شكرتم لأزيدنكم',
  },
  Time: {
    label: 'Tafsir on Surah Al-Asr 103:1–3',
    query: 'والعصر إن الإنسان لفي خسر',
  },
}

function safeHttpsUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return undefined
}

function normalizeQafPassage(raw: unknown, fallbackIndex = 0): QafPassage | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>

  const text = typeof obj.text === 'string' ? obj.text.trim() : ''
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : typeof obj.id === 'number'
        ? String(obj.id)
        : `qaf-${fallbackIndex}`

  if (!text) return null

  const rawPages = Array.isArray(obj.pages) ? obj.pages : []
  const pages: QafPageRef[] = rawPages
    .map((p): QafPageRef | null => {
      if (!p || typeof p !== 'object') return null
      const pageObj = p as Record<string, unknown>
      const volRaw = pageObj.vol ?? pageObj.volume
      const pageRaw = pageObj.page ?? pageObj.number
      const vol =
        typeof volRaw === 'string' && volRaw.trim()
          ? volRaw.trim()
          : typeof volRaw === 'number'
            ? String(volRaw)
            : undefined
      const page =
        typeof pageRaw === 'number' || (typeof pageRaw === 'string' && pageRaw.trim())
          ? pageRaw
          : undefined
      if (vol === undefined && page === undefined) return null
      return { vol, page }
    })
    .filter((p): p is QafPageRef => p !== null)

  let book: QafBookInfo | undefined
  if (obj.book && typeof obj.book === 'object') {
    const b = obj.book as Record<string, unknown>
    book = {
      id: typeof b.id === 'string' || typeof b.id === 'number' ? String(b.id) : undefined,
      title: typeof b.title === 'string' ? b.title.trim() : undefined,
      titleArabic: typeof b.titleArabic === 'string' ? b.titleArabic.trim() : undefined,
    }
  }

  let author: QafAuthorInfo | undefined
  if (obj.author && typeof obj.author === 'object') {
    const a = obj.author as Record<string, unknown>
    author = {
      id: typeof a.id === 'string' || typeof a.id === 'number' ? String(a.id) : undefined,
      name: typeof a.name === 'string' ? a.name.trim() : undefined,
      nameArabic: typeof a.nameArabic === 'string' ? a.nameArabic.trim() : undefined,
    }
  }

  return {
    id,
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : undefined,
    text,
    englishText:
      typeof obj.englishText === 'string' && obj.englishText.trim()
        ? obj.englishText.trim()
        : undefined,
    englishSnippet:
      typeof obj.englishSnippet === 'string' && obj.englishSnippet.trim()
        ? obj.englishSnippet.trim()
        : undefined,
    url: safeHttpsUrl(obj.url),
    turathUrl: safeHttpsUrl(obj.turathUrl),
    pages,
    book,
    author,
    sequenceNumber: typeof obj.sequenceNumber === 'number' ? obj.sequenceNumber : undefined,
  }
}

function classifyQafError(
  status: number,
  configured: boolean | undefined,
  fallbackMessage?: string
): { code: QafErrorCode; error: string } {
  if (status === 503 || configured === false) {
    return {
      code: 'unconfigured',
      error: 'Additional tafsir search is not available in this preview yet.',
    }
  }
  if (status === 429) {
    return {
      code: 'rate_limited',
      error: 'Too many requests right now. Please wait a moment and try again.',
    }
  }
  if (status === 400) {
    return {
      code: 'bad_request',
      error: fallbackMessage || 'Please enter a topic or verse to search.',
    }
  }
  if (status === 404) {
    return {
      code: 'not_found',
      error: 'That commentary passage could not be found.',
    }
  }
  return {
    code: 'error',
    error: 'Unable to load commentary right now. Please try again shortly.',
  }
}

export async function searchQafPassages(query: string, limit = 5): Promise<QafSearchOutcome> {
  const trimmed = query.trim()
  if (!trimmed) {
    return {
      ok: false,
      status: 400,
      code: 'bad_request',
      error: 'Enter a topic, verse phrase, or Arabic keyword to search Qaf.',
    }
  }

  try {
    const response = await fetch('/api/qaf/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: trimmed, limit }),
    })

    const payload = (await response.json().catch(() => ({}))) as {
      ok?: boolean
      configured?: boolean
      error?: string
      data?: { results?: unknown[]; passages?: unknown[] } | unknown[]
    }

    if (!response.ok || payload.ok === false) {
      const classified = classifyQafError(response.status, payload.configured, payload.error)
      return {
        ok: false,
        status: response.status,
        ...classified,
      }
    }

    const rawList = Array.isArray(payload.data)
      ? payload.data
      : Array.isArray(payload.data?.results)
        ? payload.data.results
        : Array.isArray(payload.data?.passages)
          ? payload.data.passages
          : []

    const results = rawList
      .map((item, idx) => normalizeQafPassage(item, idx))
      .filter((item): item is QafPassage => item !== null)

    return { ok: true, results }
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'error',
      error: 'Network error while reaching Qaf library search. Please try again.',
    }
  }
}

export async function fetchQafPassageContext(
  passageId: string,
  radius = 1
): Promise<QafPassageContextOutcome> {
  const trimmedId = passageId.trim()
  if (!trimmedId) {
    return {
      ok: false,
      status: 400,
      code: 'bad_request',
      error: 'Missing passage identifier.',
    }
  }

  try {
    const response = await fetch(
      `/api/qaf/search?passageId=${encodeURIComponent(trimmedId)}&radius=${encodeURIComponent(String(radius))}`
    )

    const payload = (await response.json().catch(() => ({}))) as {
      ok?: boolean
      configured?: boolean
      error?: string
      data?: Record<string, unknown>
    }

    if (!response.ok || payload.ok === false) {
      const classified = classifyQafError(response.status, payload.configured, payload.error)
      return {
        ok: false,
        status: response.status,
        ...classified,
      }
    }

    const dataObj = payload.data && typeof payload.data === 'object' ? payload.data : {}
    const centerRaw =
      dataObj.passage && typeof dataObj.passage === 'object' ? dataObj.passage : dataObj
    const passage = normalizeQafPassage(centerRaw, 0)

    if (!passage) {
      return {
        ok: false,
        status: 502,
        code: 'error',
        error: 'Received an unexpected passage format from Qaf.',
      }
    }

    const rawBefore = Array.isArray(dataObj.before) ? dataObj.before : []
    const rawAfter = Array.isArray(dataObj.after) ? dataObj.after : []

    const before = rawBefore
      .map((item, idx) => normalizeQafPassage(item, idx))
      .filter((item): item is QafPassage => item !== null)
    const after = rawAfter
      .map((item, idx) => normalizeQafPassage(item, idx))
      .filter((item): item is QafPassage => item !== null)

    return { ok: true, passage, before, after }
  } catch {
    return {
      ok: false,
      status: 0,
      code: 'error',
      error: 'Network error while loading surrounding context. Please try again.',
    }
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
