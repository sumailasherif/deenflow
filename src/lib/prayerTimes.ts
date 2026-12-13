export const MAURITIUS_TIME_ZONE = 'Indian/Mauritius'

export const DAILY_PRAYERS = [
  { name: 'Fajr', key: 'Fajr' },
  { name: 'Dhuhr', key: 'Dhuhr' },
  { name: 'Asr', key: 'Asr' },
  { name: 'Maghrib', key: 'Maghrib' },
  { name: 'Isha', key: 'Isha' },
] as const

export type PrayerKey = (typeof DAILY_PRAYERS)[number]['key']

export interface PrayerTimings {
  Fajr: string
  Dhuhr: string
  Asr: string
  Maghrib: string
  Isha: string
}

export interface PrayerTimesForDate {
  date: string
  location: string
  timezone: string
  calculationMethod: string
  timings: PrayerTimings
}

interface PrayerTimesApiResponse extends PrayerTimesForDate {
  error?: string
}

const datePartFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: MAURITIUS_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

const clockPartFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: MAURITIUS_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export function getMauritiusPrayerDate(date: Date): string {
  const parts = Object.fromEntries(
    datePartFormatter.formatToParts(date).map(({ type, value }) => [type, value])
  )
  return `${parts.day}-${parts.month}-${parts.year}`
}

export function addPrayerDateDays(dateParam: string, days: number): string {
  const [day, month, year] = dateParam.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day + days))
  return `${String(shifted.getUTCDate()).padStart(2, '0')}-${String(
    shifted.getUTCMonth() + 1
  ).padStart(2, '0')}-${shifted.getUTCFullYear()}`
}

export function getMauritiusClockSeconds(date: Date): number {
  const parts = Object.fromEntries(
    clockPartFormatter.formatToParts(date).map(({ type, value }) => [type, value])
  )
  return Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)
}

export function parsePrayerTimeSeconds(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return hours * 3600 + minutes * 60
}

export function formatPrayerTime(time: string): string {
  const seconds = parsePrayerTimeSeconds(time)
  if (seconds === null) return '--'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const period = hours >= 12 ? 'PM' : 'AM'
  const hour12 = hours % 12 || 12
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`
}

export function findNextPrayer(
  today: PrayerTimesForDate | null,
  tomorrow: PrayerTimesForDate | null,
  now: Date
): { name: PrayerKey; time: string; secondsUntil: number; isTomorrow: boolean } | null {
  if (!today) return null
  const currentSeconds = getMauritiusClockSeconds(now)

  for (const prayer of DAILY_PRAYERS) {
    const time = today.timings[prayer.key]
    const prayerSeconds = parsePrayerTimeSeconds(time)
    if (prayerSeconds !== null && prayerSeconds > currentSeconds) {
      return {
        name: prayer.key,
        time,
        secondsUntil: prayerSeconds - currentSeconds,
        isTomorrow: false,
      }
    }
  }

  const fajrTomorrow = tomorrow?.timings.Fajr
  const fajrSeconds = fajrTomorrow ? parsePrayerTimeSeconds(fajrTomorrow) : null
  if (fajrTomorrow && fajrSeconds !== null) {
    return {
      name: 'Fajr',
      time: fajrTomorrow,
      secondsUntil: 24 * 60 * 60 - currentSeconds + fajrSeconds,
      isTomorrow: true,
    }
  }

  return null
}

export async function fetchMauritiusPrayerTimes(date: string): Promise<PrayerTimesForDate> {
  const params = new URLSearchParams({ date })
  const response = await fetch(`/api/prayer/times?${params.toString()}`)
  const payload = (await response.json().catch(() => ({}))) as PrayerTimesApiResponse
  if (!response.ok) {
    throw new Error(payload.error || 'Prayer times are unavailable right now.')
  }
  if (!payload.timings || !payload.timings.Fajr || !payload.timings.Isha) {
    throw new Error('The prayer-times response was incomplete.')
  }
  return payload
}
