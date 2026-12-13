import {
  checkRateLimit,
  enforceMethod,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import {
  getGoogleAccessToken,
  upsertGoogleCalendarEvent,
} from '../_lib/googleCalendar.js'
import { createUserSupabaseClient, verifySupabaseUser } from '../_lib/supabaseServer.js'

interface SyncBody {
  blockIds?: unknown
  timeZone?: unknown
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['POST'])) return
  const user = await verifySupabaseUser(req)
  if (!user) {
    sendJson(res, 401, { error: 'Sign in to sync schedule blocks to Google Calendar.' })
    return
  }
  const limit = checkRateLimit(`google-calendar-sync:${user.id}`, 12, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Please wait before syncing more schedule blocks.' })
    return
  }

  const parsed = await readJsonBody<SyncBody>(req, 8 * 1024)
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error })
    return
  }
  const rawIds = Array.isArray(parsed.data.blockIds) ? parsed.data.blockIds : []
  const blockIds = [...new Set(rawIds)]
  if (
    blockIds.length === 0 ||
    blockIds.length > 50 ||
    blockIds.some((id) => !Number.isInteger(Number(id)) || Number(id) <= 0)
  ) {
    sendJson(res, 400, { error: 'Choose between 1 and 50 saved schedule blocks to sync.' })
    return
  }

  const timeZone =
    typeof parsed.data.timeZone === 'string' && parsed.data.timeZone.length <= 80
      ? parsed.data.timeZone
      : ''
  if (!timeZone) {
    sendJson(res, 400, { error: 'A valid time zone is required to create calendar events.' })
    return
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
  } catch {
    sendJson(res, 400, { error: 'That time zone is not supported.' })
    return
  }

  const { accessToken, error: tokenError } = await getGoogleAccessToken(user)
  if (!accessToken) {
    const status = tokenError?.includes('Reconnect') || tokenError?.includes('Connect Google')
      ? 409
      : 503
    sendJson(res, status, { error: tokenError ?? 'Could not authorize Google Calendar.' })
    return
  }

  const client = createUserSupabaseClient(user)
  if (!client) {
    sendJson(res, 503, { error: 'Supabase is not configured.' })
    return
  }
  const numericIds = blockIds.map(Number)
  const { data: blocks, error: blocksError } = await client
    .from('schedule_blocks')
    .select('id, block_date, start_time, title, subtitle, category')
    .in('id', numericIds)
    .eq('user_id', user.id)

  if (blocksError) {
    sendJson(res, 500, { error: 'Could not load your saved schedule blocks.' })
    return
  }
  if (!blocks?.length) {
    sendJson(res, 404, { error: 'No saved schedule blocks were found.' })
    return
  }

  const results: Array<{ id: number; ok: boolean; error?: string }> = []
  for (const block of blocks) {
    const result = await upsertGoogleCalendarEvent(user, accessToken, block, timeZone)
    results.push({ id: block.id, ...result })
  }
  const synced = results.filter((result) => result.ok).map((result) => result.id)
  const failed = results.filter((result) => !result.ok)
  sendJson(res, failed.length ? 207 : 200, {
    syncedBlockIds: synced,
    failed,
    message: `${synced.length} of ${results.length} blocks synced.`,
  })
}
