import { ScheduleBlock } from '../types'

const ENV_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || ''

const CLIENT_ID_STORAGE_KEY = 'deenflow.googleClientId.v1'
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.events'

export function getGoogleClientId(): string {
  if (ENV_CLIENT_ID) return ENV_CLIENT_ID
  try {
    return window.localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() || ''
  } catch {
    return ''
  }
}

export function saveGoogleClientId(clientId: string): void {
  try {
    const trimmed = clientId.trim()
    if (trimmed) {
      window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed)
    } else {
      window.localStorage.removeItem(CLIENT_ID_STORAGE_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

export function isGoogleCalendarConfigured(): boolean {
  return Boolean(getGoogleClientId())
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function parseTimeMinutes(hhmm: string): { h: number; m: number } {
  const [hStr, mStr] = hhmm.split(':')
  return { h: Number(hStr) || 9, m: Number(mStr) || 0 }
}

function toEventRangeIso(dayKey: string, hhmm: string, durationMin = 45): {
  startIso: string
  endIso: string
} {
  const [y, mo, d] = dayKey.split('-').map(Number)
  const { h, m } = parseTimeMinutes(hhmm)
  const start = new Date(y, (mo || 1) - 1, d || 1, h, m, 0)
  const end = new Date(start.getTime() + durationMin * 60 * 1000)
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  }
}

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

export async function requestGoogleCalendarToken(overrideClientId?: string): Promise<string> {
  const clientId = (overrideClientId ?? getGoogleClientId()).trim()
  if (!clientId) {
    throw new Error('Enter your free Google OAuth Client ID to connect.')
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
      client_id: clientId,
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
}

/**
 * Automatically fetches personal Google Calendar events for a given YYYY-MM-DD day
 * with stable `gcal-<eventId>` IDs so repeated auto-syncs never duplicate blocks.
 */
export async function fetchGoogleEventsForDay(
  accessToken: string,
  dayKey: string
): Promise<ScheduleBlock[]> {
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
    .map((ev, idx) => {
      const startDt = ev.start?.dateTime ? new Date(ev.start.dateTime) : null
      const time = startDt
        ? `${pad2(startDt.getHours())}:${pad2(startDt.getMinutes())}`
        : '09:00'
      return {
        id: `gcal-${dayKey}-${ev.id || idx}`,
        dayKey,
        time,
        title: ev.summary || 'Google Calendar event',
        subtitle: 'Google Calendar · Live',
        category: 'work' as const,
      }
    })
}

/**
 * Automatically pushes a newly created DeenFlow block to the user's primary Google Calendar.
 */
export async function pushSingleBlockToGoogleCalendar(
  accessToken: string,
  block: Omit<ScheduleBlock, 'id'>
): Promise<boolean> {
  const { startIso, endIso } = toEventRangeIso(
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
        description: `${block.subtitle} · Synced automatically from DeenFlow`,
        start: { dateTime: startIso },
        end: { dateTime: endIso },
      }),
    }
  )
  return res.ok
}
