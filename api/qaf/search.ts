import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  getQueryParam,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { readQafPassage, searchQafLibrary } from '../_lib/qaf.js'

interface QafSearchBody {
  query?: unknown
  limit?: unknown
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET', 'POST'])) return

  const ip = getClientIp(req)
  const limit = checkRateLimit(`qaf:${ip}`, 30, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many Qaf library requests. Please wait a moment.' })
    return
  }

  if ((req.method || 'GET').toUpperCase() === 'GET') {
    const passageId = (getQueryParam(req, 'passageId') || '').trim()
    const radiusRaw = Number(getQueryParam(req, 'radius') || '1')

    if (!passageId || passageId.length > 120) {
      sendJson(res, 400, { error: 'Provide a valid passageId query parameter.' })
      return
    }

    const result = await readQafPassage(passageId, Number.isFinite(radiusRaw) ? radiusRaw : 1)
    sendJson(res, result.status, result)
    return
  }

  const parsed = await readJsonBody<QafSearchBody>(req, 16 * 1024)
  if (!parsed.ok) {
    sendJson(res, parsed.status, { error: parsed.error })
    return
  }

  const query = typeof parsed.data.query === 'string' ? parsed.data.query.trim() : ''
  const maxResults = typeof parsed.data.limit === 'number' ? parsed.data.limit : 5

  if (!query || query.length > 240) {
    sendJson(res, 400, { error: 'Provide a search query between 1 and 240 characters.' })
    return
  }

  const result = await searchQafLibrary(query, maxResults)
  sendJson(res, result.status, result)
}
