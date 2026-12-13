import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { fetchQuranChapters } from '../_lib/quranFoundation.js'

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const limit = checkRateLimit(`quran-chapters:${getClientIp(req)}`, 30, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many chapter requests. Please try again shortly.' })
    return
  }

  try {
    const chapters = await fetchQuranChapters()
    sendJson(res, 200, { chapters }, 'public, max-age=3600, s-maxage=86400')
  } catch {
    sendJson(res, 502, { error: 'Could not load the Qur’an chapter list right now.' })
  }
}
