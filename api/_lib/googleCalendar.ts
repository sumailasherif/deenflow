import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import type { VerifiedSupabaseUser } from './supabaseServer.js'
import { createUserSupabaseClient } from './supabaseServer.js'

const GOOGLE_API_ROOT = 'https://www.googleapis.com/calendar/v3/calendars/primary/events'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'

export interface CalendarScheduleRow {
  id: number
  block_date: string
  start_time: string
  title: string
  subtitle: string | null
  category: string
}

interface GoogleTokens {
  access_token?: string
  refresh_token?: string
  scope?: string
  error?: string
}

interface GoogleCalendarEvent {
  summary: string
  description: string
  start: { dateTime: string; timeZone: string }
  end: { dateTime: string; timeZone: string }
  reminders: {
    useDefault: boolean
    overrides: Array<{ method: 'popup'; minutes: number }>
  }
  extendedProperties: { private: Record<string, string> }
}

function googleClientCredentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

function tokenEncryptionKey(): Buffer {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('Calendar token encryption is not configured.')
  return createHash('sha256').update('deenflow-google-calendar-v1:').update(secret).digest()
}

export function encryptGoogleRefreshToken(token: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', tokenEncryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `v1.${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`
}

function decryptGoogleRefreshToken(payload: string): string {
  const [version, ivPart, tagPart, encryptedPart] = payload.split('.')
  if (version !== 'v1' || !ivPart || !tagPart || !encryptedPart) {
    throw new Error('Saved Google Calendar connection is invalid.')
  }
  const decipher = createDecipheriv(
    'aes-256-gcm',
    tokenEncryptionKey(),
    Buffer.from(ivPart, 'base64url')
  )
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedPart, 'base64url')),
    decipher.final(),
  ]).toString('utf8')
}

export async function getGoogleConnection(user: VerifiedSupabaseUser) {
  const client = createUserSupabaseClient(user)
  if (!client) return { connection: null, error: 'Supabase is not configured.' }
  const { data, error } = await client
    .from('google_calendar_connections')
    .select('google_email, encrypted_refresh_token')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) {
    if (error.code === '42P01') {
      return { connection: null, error: 'Apply the Google Calendar database migration first.' }
    }
    return { connection: null, error: 'Could not read the Google Calendar connection.' }
  }
  return { connection: data ?? null, error: null }
}

export async function saveGoogleConnection(
  user: VerifiedSupabaseUser,
  refreshToken: string,
  googleEmail: string
): Promise<{ ok: boolean; error?: string }> {
  const client = createUserSupabaseClient(user)
  if (!client) return { ok: false, error: 'Supabase is not configured.' }
  let encryptedRefreshToken: string
  try {
    encryptedRefreshToken = encryptGoogleRefreshToken(refreshToken)
  } catch {
    return { ok: false, error: 'Calendar token encryption is not configured.' }
  }
  const { error } = await client.from('google_calendar_connections').upsert(
    {
      user_id: user.id,
      google_email: googleEmail,
      encrypted_refresh_token: encryptedRefreshToken,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  )
  if (error) {
    if (error.code === '42P01') {
      return { ok: false, error: 'Apply the Google Calendar database migration first.' }
    }
    return { ok: false, error: 'Could not save the Google Calendar connection.' }
  }
  return { ok: true }
}

export async function removeGoogleConnection(
  user: VerifiedSupabaseUser
): Promise<{ ok: boolean; error?: string }> {
  const client = createUserSupabaseClient(user)
  if (!client) return { ok: false, error: 'Supabase is not configured.' }
  const { connection, error } = await getGoogleConnection(user)
  if (error) return { ok: false, error }
  if (connection) {
    try {
      const refreshToken = decryptGoogleRefreshToken(connection.encrypted_refresh_token)
      await fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: refreshToken }),
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // Remove the saved connection even if Google revocation is temporarily unavailable.
    }
  }
  const { error: deleteError } = await client
    .from('google_calendar_connections')
    .delete()
    .eq('user_id', user.id)
  if (deleteError) return { ok: false, error: 'Could not disconnect Google Calendar.' }
  return { ok: true }
}

export async function exchangeGoogleAuthorizationCode(
  code: string,
  redirectUri: string
): Promise<
  | { ok: true; refreshToken: string | null; email: string; scope: string }
  | { ok: false; error: string }
> {
  const credentials = googleClientCredentials()
  if (!credentials) return { ok: false, error: 'Google OAuth is not configured yet.' }

  let tokenResponse: Response
  try {
    tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    })
  } catch {
    return { ok: false, error: 'Google could not be reached. Please try again.' }
  }

  const tokens = (await tokenResponse.json().catch(() => ({}))) as GoogleTokens
  if (!tokenResponse.ok || !tokens.access_token) {
    return { ok: false, error: 'Google did not approve the calendar connection.' }
  }

  const grantedScopes = (tokens.scope ?? '').split(/\s+/)
  if (!grantedScopes.includes('https://www.googleapis.com/auth/calendar.events')) {
    return { ok: false, error: 'Google Calendar event access was not granted.' }
  }

  let userInfoResponse: Response
  try {
    userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })
  } catch {
    return { ok: false, error: 'Could not verify the Google account. Please try again.' }
  }
  const userInfo = (await userInfoResponse.json().catch(() => ({}))) as {
    email?: string
    email_verified?: boolean
  }
  if (!userInfoResponse.ok || !userInfo.email || userInfo.email_verified !== true) {
    return { ok: false, error: 'Could not verify the Google account email.' }
  }

  return {
    ok: true,
    refreshToken: tokens.refresh_token ?? null,
    email: userInfo.email,
    scope: tokens.scope ?? '',
  }
}

export async function getGoogleAccessToken(
  user: VerifiedSupabaseUser
): Promise<{ accessToken: string | null; error?: string }> {
  const { connection, error } = await getGoogleConnection(user)
  if (error) return { accessToken: null, error }
  if (!connection) return { accessToken: null, error: 'Connect Google Calendar first.' }

  const credentials = googleClientCredentials()
  if (!credentials) {
    return { accessToken: null, error: 'Google OAuth is not configured yet.' }
  }

  let refreshToken: string
  try {
    refreshToken = decryptGoogleRefreshToken(connection.encrypted_refresh_token)
  } catch {
    return { accessToken: null, error: 'Reconnect Google Calendar to continue syncing.' }
  }

  let response: Response
  try {
    response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    })
  } catch {
    return { accessToken: null, error: 'Google could not be reached. Please try again.' }
  }

  const tokens = (await response.json().catch(() => ({}))) as GoogleTokens
  if (!response.ok || !tokens.access_token) {
    return {
      accessToken: null,
      error: 'Google Calendar access expired. Reconnect your Google account.',
    }
  }
  return { accessToken: tokens.access_token }
}

function getDurationMinutes(block: CalendarScheduleRow): number {
  if (block.category === 'prayer') return 30
  const hours = block.subtitle?.match(/(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)/i)
  const minutes = block.subtitle?.match(/(\d+)\s*(?:m|min|mins|minutes?)/i)
  const duration =
    (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0)
  return duration > 0 ? Math.min(12 * 60, Math.round(duration)) : 60
}

function zonedLocalDateTimeToIso(day: string, time: string, timeZone: string): string {
  const [year, month, date] = day.split('-').map(Number)
  const [hour, minute, second = 0] = time.split(':').map(Number)
  const targetAsUtc = Date.UTC(year, month - 1, date, hour, minute, second)
  let candidate = targetAsUtc
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date(candidate))
        .filter((part) => part.type !== 'literal')
        .map((part) => [part.type, Number(part.value)])
    )
    const observedAsUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    )
    candidate += targetAsUtc - observedAsUtc
  }
  return new Date(candidate).toISOString()
}

function makeCalendarEvent(
  user: VerifiedSupabaseUser,
  block: CalendarScheduleRow,
  timeZone: string
): GoogleCalendarEvent {
  const startTime = block.start_time.slice(0, 8)
  const start = zonedLocalDateTimeToIso(block.block_date, startTime, timeZone)
  const end = new Date(
    new Date(start).getTime() + getDurationMinutes(block) * 60_000
  ).toISOString()
  return {
    summary: block.title,
    description: block.subtitle ?? 'Planned in DeenFlow',
    start: { dateTime: start, timeZone },
    end: { dateTime: end, timeZone },
    reminders: {
      useDefault: false,
      overrides: [{ method: 'popup', minutes: 10 }],
    },
    extendedProperties: {
      private: {
        deenflow_user_id: user.id,
        deenflow_schedule_block_id: String(block.id),
      },
    },
  }
}

export async function upsertGoogleCalendarEvent(
  user: VerifiedSupabaseUser,
  accessToken: string,
  block: CalendarScheduleRow,
  timeZone: string
): Promise<{ ok: boolean; error?: string }> {
  const eventId = createHash('sha256')
    .update(`${user.id}:${block.id}`)
    .digest('hex')
    .slice(0, 32)
  const event = makeCalendarEvent(user, block, timeZone)
  const eventUrl = `${GOOGLE_API_ROOT}/${eventId}`
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  }

  try {
    let response = await fetch(eventUrl, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(event),
    })
    if (response.status === 404) {
      response = await fetch(GOOGLE_API_ROOT, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...event, id: eventId }),
      })
      if (response.status === 409) {
        response = await fetch(eventUrl, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(event),
        })
      }
    }
    if (!response.ok) {
      return { ok: false, error: 'Google Calendar could not save this block.' }
    }
    return { ok: true }
  } catch {
    return { ok: false, error: 'Google Calendar could not be reached. Please try again.' }
  }
}
