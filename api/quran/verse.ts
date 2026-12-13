import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  getQueryParam,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { fetchQuranVerse } from '../_lib/quranFoundation.js'

const VERSE_KEY_RE = /^([1-9]|[1-9]\d|10\d|11[0-4]):([1-9]\d{0,2})$/
const TRANSLATION_ID_RE = /^\d{1,4}$/

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const ip = getClientIp(req)
  const limit = checkRateLimit(`quran-verse:${ip}`, 60, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many verse requests. Please try again shortly.' })
    return
  }

  const verseKey = (getQueryParam(req, 'key') || '').trim()
  const translationId = (getQueryParam(req, 'translation') || '20').trim()

  if (!VERSE_KEY_RE.test(verseKey)) {
    sendJson(res, 400, {
      error: 'Invalid verse key. Expected format like "2:153" or "94:7".',
    })
    return
  }

  if (!TRANSLATION_ID_RE.test(translationId)) {
    sendJson(res, 400, { error: 'Invalid translation ID.' })
    return
  }

  const verse = await fetchQuranVerse(verseKey, translationId)
  if (!verse) {
    sendJson(res, 404, { error: `Could not load verse ${verseKey}.` })
    return
  }

  sendJson(res, 200, { verse }, 'public, max-age=3600, s-maxage=86400')
}
