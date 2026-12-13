import {
  checkRateLimit,
  enforceMethod,
  getClientIp,
  getQueryParam,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../_lib/http.js'
import { fetchQuranChapter } from '../_lib/quranFoundation.js'

const CHAPTER_ID_RE = /^(?:[1-9]|[1-9]\d|10\d|11[0-4])$/
const TRANSLATION_ID_RE = /^\d{1,4}$/

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET'])) return

  const limit = checkRateLimit(`quran-chapter:${getClientIp(req)}`, 12, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many chapter requests. Please try again shortly.' })
    return
  }

  const chapterId = (getQueryParam(req, 'id') || '').trim()
  const translationId = (getQueryParam(req, 'translation') || '20').trim()

  if (!CHAPTER_ID_RE.test(chapterId)) {
    sendJson(res, 400, { error: 'Choose a Qur’an chapter from 1 to 114.' })
    return
  }
  if (!TRANSLATION_ID_RE.test(translationId)) {
    sendJson(res, 400, { error: 'Invalid translation ID.' })
    return
  }

  try {
    const verses = await fetchQuranChapter(Number(chapterId), translationId)
    sendJson(
      res,
      200,
      { chapterId: Number(chapterId), verses },
      'public, max-age=3600, s-maxage=86400'
    )
  } catch (error) {
    sendJson(res, 502, {
      error:
        error instanceof Error
          ? error.message
          : 'Could not load this Qur’an chapter right now.',
    })
  }
}
