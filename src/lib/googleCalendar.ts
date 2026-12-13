import { ScheduleBlock } from '../types'

const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''

const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events'

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(GOOGLE_CLIENT_ID)
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function parseTimeMinutes(hhmm: string): { h: number; m: number } {
  const [hStr, mStr] = hhmm.split(':')
  return { h: Number(hStr) || 9, m: Number(mStr) || 0 }
}

function addMinutesToTime(dayKey: string, hhmm: string, durationMin = 45): {
  startIso: string
  endIso: string
  startCompact: string
  endCompact: string
} {
  const [y, mo, d] = dayKey.split('-').map(Number)
  const { h, m } = parseTimeMinutes(hhmm)
  const start = new Date(y, (mo || 1) - 1, d || 1, h, m, 0)
  const end = new Date(start.getTime() + durationMin * 60 * 1000)

  const fmtCompact = (dt: Date) =>
    `${dt.getFullYear()}${pad2(dt.getMonth() + 1)}${pad2(dt.getDate())}T${pad2(dt.getHours())}${pad2(dt.getMinutes())}00`

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    startCompact: fmtCompact(start),
    endCompact: fmtCompact(end),
  }
}

/**
 * Zero-setup Google Calendar deep link — works immediately with no API key.
 */
export function buildGoogleCalendarEventUrl(block: ScheduleBlock): string {
  const { startCompact, endCompact } = addMinutesToTime(
    block.dayKey,
    block.time,
    block.category === 'prayer' ? 20 : 45
  )
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: block.title,
    dates: `${startCompact}/${endCompact}`,
    details: `${block.subtitle} · Planned in DeenFlow`,
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

/**
 * Zero-setup .ics download for importing the whole day into Google/Apple Calendar.
 */
export function downloadDayIcs(dayKey: string, blocks: ScheduleBlock[]): void {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DeenFlow//Schedule//EN',
    'CALSCALE:GREGORIAN',
  ]

  for (const block of blocks) {
    const { startCompact, endCompact } = addMinutesToTime(
      block.dayKey,
      block.time,
      block.category === 'prayer' ? 20 : 45
    )
    lines.push(
      'BEGIN:VEVENT',
      `UID:${block.id}@deenflow.app`,
      `DTSTART:${startCompact}`,
      `DTEND:${endCompact}`,
      `SUMMARY:${block.title.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:${block.subtitle.replace(/[,;]/g, ' ')} · DeenFlow`,
      'END:VEVENT'
    )
  }

  lines.push('END:VCALENDAR')
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `deenflow-${dayKey}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Load Google Identity Services script dynamically (free, client-side OAuth2).
 */
function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const win = window as unknown as { google?: { accounts?: { oauth2?: unknown } } }
    if (win.google?.accounts?.oauth2) {
      resolve()
      return
    }
    const existing = document.getElementById('google-gis-script') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google script')), {
        once: true,
      })
      return
    }
    const script = document.createElement('script')
    script.id = 'google-gis-script'
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google Identity Services'))
    document.head.appendChild(script)
  })
}

interface GoogleTokenResponse {
  access_token?: string
  error?: string
}

export async function requestGoogleCalendarToken(): Promise<string> {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error('Add VITE_GOOGLE_CLIENT_ID to .env.local to enable live OAuth sync.')
  }
  await loadGisScript()

  const win = window as unknown as {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (res: GoogleTokenResponse) => void
          }) => { requestAccessToken: (opts?: { prompt?: string }) => void }
        }
      }
    }
  }

  const oauth2 = win.google?.accounts?.oauth2
  if (!oauth2) {
    throw new Error('Google OAuth client unavailable.')
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: CALENDAR_SCOPE,
      callback: (res) => {
        if (res.error || !res.access_token) {
          reject(new Error(res.error || 'Google sign-in was cancelled.'))
          return
        }
        resolve(res.access_token)
      },
    })
    client.requestAccessToken({ prompt: 'consent' })
  })
}

interface GCalEventItem {
  id?: string
  summary?: string
  start?: { dateTime?: string; date?: string }
  end?: { dateTime?: string; date?: string }
}

/**
 * Fetch personal Google Calendar events for a given YYYY-MM-DD date.
 */
export async function fetchGoogleEventsForDay(
  accessToken: string,
  dayKey: string
): Promise<Omit<ScheduleBlock, 'id'>[]> {
  const [y, mo, d] = dayKey.split('-').map(Number)
  const startOfDay = new Date(y, (mo || 1) - 1, d || 1, 0, 0, 0)
  const endOfDay = new Date(y, (mo || 1) - 1, d || 1, 23, 59, 59)

  const params = new URLSearchParams({
    timeMin: startOfDay.toISOString(),
    timeMax: endOfDay.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
  })

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  )

  if (!res.ok) {
    throw new Error(`Google Calendar returned ${res.status}`)
  }

  const data = (await res.json()) as { items?: GCalEventItem[] }
  const items = data.items ?? []

  return items
    .filter((ev) => Boolean(ev.summary))
    .map((ev) => {
      const startDt = ev.start?.dateTime ? new Date(ev.start.dateTime) : null
      const time = startDt
        ? `${pad2(startDt.getHours())}:${pad2(startDt.getMinutes())}`
        : '09:00'
      return {
        dayKey,
        time,
        title: ev.summary || 'Google Calendar event',
        subtitle: 'Google Calendar',
        category: 'work' as const,
      }
    })
}

/**
 * Push DeenFlow blocks to the user's primary Google Calendar.
 */
export async function pushBlocksToGoogleCalendar(
  accessToken: string,
  blocks: ScheduleBlock[]
): Promise<number> {
  let created = 0
  for (const block of blocks) {
    const { startIso, endIso } = addMinutesToTime(
      block.dayKey,
      block.time,
      block.category === 'prayer' ? 20 : 45
    )
    const res = await fetch(
      'https://www.googleapis.com/calendar/v3/calendars/primary/events',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: block.title,
          description: `${block.subtitle} · Synced from DeenFlow`,
          start: { dateTime: startIso },
          end: { dateTime: endIso },
        }),
      }
    )
    if (res.ok) created += 1
  }
  return created
}
