import {
  checkRateLimit,
  enforceMethod,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import {
  exchangeGoogleAuthorizationCode,
  getGoogleConnection,
  saveGoogleConnection,
} from '../_lib/googleCalendar.js'
import { verifySupabaseUser } from '../_lib/supabaseServer.js'

interface ConnectBody {
  code?: unknown
}

function isSameOriginRequest(req: ApiRequest): boolean {
  const origin = req.headers.origin
  const requestedWith = req.headers['x-requested-with']
  const host = req.headers.host
  if (
    typeof origin !== 'string' ||
    requestedWith !== 'XmlHttpRequest' ||
    typeof host !== 'string'
  ) {
    return false
  }
  try {
    const parsed = new URL(origin)
    const localHttp =
      parsed.protocol === 'http:' && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(parsed.host)
    return parsed.host === host && (parsed.protocol === 'https:' || localHttp)
  } catch {
    return false
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['POST'])) return
  if (!isSameOriginRequest(req)) {
    sendJson(res, 403, { error: 'Calendar connection requests must come from DeenFlow.' })
    return
  }

  const user = await verifySupabaseUser(req)
  if (!user) {
    sendJson(res, 401, { error: 'Sign in to connect your own Google Calendar.' })
    return
  }
  const limit = checkRateLimit(`google-calendar-connect:${user.id}`, 5, 10 * 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Please wait before reconnecting Google Calendar.' })
    return
  }

  const parsed = await readJsonBody<ConnectBody>(req, 8 * 1024)
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error })
    return
  }
  const code = typeof parsed.data.code === 'string' ? parsed.data.code.trim() : ''
  if (!code || code.length > 4096) {
    sendJson(res, 400, { error: 'Google did not return a valid authorization code.' })
    return
  }

  const exchanged = await exchangeGoogleAuthorizationCode(code, req.headers.origin as string)
  if (!exchanged.ok) {
    sendJson(res, 400, { error: exchanged.error })
    return
  }

  if (!exchanged.refreshToken) {
    const existing = await getGoogleConnection(user)
    if (
      existing.connection &&
      existing.connection.google_email.toLowerCase() === exchanged.email.toLowerCase()
    ) {
      sendJson(res, 200, {
        connected: true,
        googleEmail: existing.connection.google_email,
        note: 'Existing Google Calendar connection retained.',
      })
      return
    }
    sendJson(res, 400, {
      error: 'Google did not provide offline access. Revoke DeenFlow in Google Account permissions, then connect again.',
    })
    return
  }

  const saved = await saveGoogleConnection(user, exchanged.refreshToken, exchanged.email)
  if (!saved.ok) {
    sendJson(res, 503, { error: saved.error })
    return
  }
  sendJson(res, 200, { connected: true, googleEmail: exchanged.email })
}
