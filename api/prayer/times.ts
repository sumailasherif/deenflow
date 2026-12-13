import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  getQueryParam,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'

interface AladhanTimingsResponse {
  code?: number
  status?: string
  data?: {
    timings?: Record<string, string>
  }
}

interface PrayerTimesPayload {
  date: string
  location: string
  timezone: string
  calculationMethod: string
  timings: {
    Fajr: string
    Dhuhr: string
    Asr: string
    Maghrib: string
    Isha: string
  }
}

const DATE_PARAM_RE = /^(\d{2})-(\d{2})-(\d{4})$/
const requiredPrayers = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
const cache = new Map<string, { expiresAt: number; value: PrayerTimesPayload }>()

function isValidPrayerDate(date: string): boolean {
  const match = DATE_PARAM_RE.exec(date)
  if (!match) return false
  const [, dayText, monthText, yearText] = match
  const dateValue = new Date(Number(yearText), Number(monthText) - 1, Number(dayText))
  return (
    dateValue.getFullYear() === Number(yearText) &&
    dateValue.getMonth() === Number(monthText) - 1 &&
    dateValue.getDate() === Number(dayText)
  )
}

function normalizeTime(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim())
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour > 23 || minute > 59) return null
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const limit = checkRateLimit(`prayer-times:${getClientIp(req)}`, 30, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many prayer-time requests. Please try again shortly.' })
    return
  }

  const date = (getQueryParam(req, 'date') || '').trim()
  if (!isValidPrayerDate(date)) {
    sendJson(res, 400, { error: 'Provide a valid date in DD-MM-YYYY format.' })
    return
  }

  const cached = cache.get(date)
  if (cached && cached.expiresAt > Date.now()) {
    sendJson(res, 200, cached.value, 'public, max-age=1800, s-maxage=43200')
    return
  }

  try {
    const params = new URLSearchParams({
      city: 'Port Louis',
      country: 'Mauritius',
      method: '3',
      school: '0',
      timezonestring: 'Indian/Mauritius',
    })
    const upstream = await fetch(
      `https://api.aladhan.com/v1/timingsByCity/${encodeURIComponent(date)}?${params.toString()}`,
      { headers: { Accept: 'application/json' } }
    )
    const result = (await upstream.json().catch(() => ({}))) as AladhanTimingsResponse
    if (!upstream.ok || result.code !== 200 || !result.data?.timings) {
      throw new Error('The prayer-time service returned an invalid response.')
    }

    const normalized = Object.fromEntries(
      requiredPrayers.map((prayer) => [prayer, normalizeTime(result.data?.timings?.[prayer])])
    ) as Record<(typeof requiredPrayers)[number], string | null>
    if (requiredPrayers.some((prayer) => normalized[prayer] === null)) {
      throw new Error('The prayer-time service did not return all five prayers.')
    }

    const value: PrayerTimesPayload = {
      date,
      location: 'Port Louis, Mauritius',
      timezone: 'Indian/Mauritius',
      calculationMethod: 'Muslim World League',
      timings: normalized as PrayerTimesPayload['timings'],
    }
    cache.set(date, { expiresAt: Date.now() + 12 * 60 * 60 * 1000, value })
    sendJson(res, 200, value, 'public, max-age=1800, s-maxage=43200')
  } catch {
    sendJson(res, 502, {
      error: 'Could not load Port Louis prayer times right now. Please try again shortly.',
    })
  }
}
