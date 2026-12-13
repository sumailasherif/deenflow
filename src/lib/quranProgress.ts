export interface QuranDayStats {
  hasanat: number
  verses: number
  seconds: number
  pages: number
}

export type QuranActivityByDate = Record<string, QuranDayStats>
export type QuranStatsRange = 'today' | 'week' | 'all'
export type QuranStatsSummary = Record<QuranStatsRange, QuranDayStats>

export const QURAN_ACTIVITY_STORAGE_KEY = 'deenflow.quran.activity.v1'

export const EMPTY_QURAN_DAY_STATS: QuranDayStats = {
  hasanat: 0,
  verses: 0,
  seconds: 0,
  pages: 0,
}

function safeCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : 0
}

function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

export function readQuranActivity(
  todayKey: string,
  legacyPagesToday = 0
): QuranActivityByDate {
  try {
    const raw = window.localStorage.getItem(QURAN_ACTIVITY_STORAGE_KEY)
    const stored = raw ? (JSON.parse(raw) as Record<string, Partial<QuranDayStats>>) : {}
    const activity: QuranActivityByDate = {}

    for (const [date, stats] of Object.entries(stored)) {
      if (!isDateKey(date) || !stats || typeof stats !== 'object') continue
      activity[date] = {
        hasanat: safeCount(stats.hasanat),
        verses: safeCount(stats.verses),
        seconds: safeCount(stats.seconds),
        pages: safeCount(stats.pages),
      }
    }

    if (legacyPagesToday > 0) {
      activity[todayKey] = {
        ...(activity[todayKey] ?? EMPTY_QURAN_DAY_STATS),
        pages: Math.max(activity[todayKey]?.pages ?? 0, safeCount(legacyPagesToday)),
      }
    }

    return activity
  } catch {
    return legacyPagesToday > 0
      ? { [todayKey]: { ...EMPTY_QURAN_DAY_STATS, pages: safeCount(legacyPagesToday) } }
      : {}
  }
}

export function addQuranActivity(
  activity: QuranActivityByDate,
  date: string,
  delta: Partial<QuranDayStats>
): QuranActivityByDate {
  const current = activity[date] ?? EMPTY_QURAN_DAY_STATS
  return {
    ...activity,
    [date]: {
      hasanat: current.hasanat + safeCount(delta.hasanat),
      verses: current.verses + safeCount(delta.verses),
      seconds: current.seconds + safeCount(delta.seconds),
      pages: current.pages + safeCount(delta.pages),
    },
  }
}

export function mergeQuranPages(
  activity: QuranActivityByDate,
  date: string,
  pages: number
): QuranActivityByDate {
  const current = activity[date] ?? EMPTY_QURAN_DAY_STATS
  const nextPages = Math.max(current.pages, safeCount(pages))
  if (nextPages === current.pages) return activity
  return { ...activity, [date]: { ...current, pages: nextPages } }
}

function addStats(target: QuranDayStats, value: QuranDayStats): void {
  target.hasanat += value.hasanat
  target.verses += value.verses
  target.seconds += value.seconds
  target.pages += value.pages
}

function dateKeyDaysBefore(todayKey: string, days: number): string {
  const date = new Date(`${todayKey}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() - days)
  return date.toISOString().slice(0, 10)
}

export function summarizeQuranActivity(
  activity: QuranActivityByDate,
  todayKey: string
): QuranStatsSummary {
  const summary: QuranStatsSummary = {
    today: { ...EMPTY_QURAN_DAY_STATS },
    week: { ...EMPTY_QURAN_DAY_STATS },
    all: { ...EMPTY_QURAN_DAY_STATS },
  }
  const weekStart = dateKeyDaysBefore(todayKey, 6)

  for (const [date, stats] of Object.entries(activity)) {
    addStats(summary.all, stats)
    if (date === todayKey) addStats(summary.today, stats)
    if (date >= weekStart && date <= todayKey) addStats(summary.week, stats)
  }

  return summary
}
