import { translateArabicPassagesToEnglish } from '../_lib/aiProvider.js'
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

function extractPassageInput(raw: unknown, fallbackId: string) {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const text = typeof obj.text === 'string' ? obj.text.trim() : ''
  if (!text) return null
  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : typeof obj.id === 'number'
        ? String(obj.id)
        : fallbackId
  const book = obj.book && typeof obj.book === 'object' ? (obj.book as Record<string, unknown>) : null
  const author =
    obj.author && typeof obj.author === 'object' ? (obj.author as Record<string, unknown>) : null
  return {
    id,
    text,
    bookTitle: typeof book?.title === 'string' ? book.title : undefined,
    authorName: typeof author?.name === 'string' ? author.name : undefined,
  }
}

async function attachEnglishTranslationsToSearch(data: unknown): Promise<unknown> {
  if (!data || typeof data !== 'object') return data
  const container = data as Record<string, unknown>
  const listKey = Array.isArray(container.results)
    ? 'results'
    : Array.isArray(container.passages)
      ? 'passages'
      : null
  if (!listKey) return data

  const rawList = container[listKey] as unknown[]
  const inputs = rawList
    .map((item, idx) => extractPassageInput(item, `qaf-${idx}`))
    .filter((item): item is NonNullable<typeof item> => item !== null)

  const translations = await translateArabicPassagesToEnglish(inputs)
  if (Object.keys(translations).length === 0) return data

  const enriched = rawList.map((item, idx) => {
    if (!item || typeof item !== 'object') return item
    const obj = item as Record<string, unknown>
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : typeof obj.id === 'number'
          ? String(obj.id)
          : `qaf-${idx}`
    const translated = translations[id]
    if (!translated) return item
    return {
      ...obj,
      englishText: translated.englishText,
      englishSnippet: translated.englishSnippet,
    }
  })

  return {
    ...container,
    [listKey]: enriched,
  }
}

async function attachEnglishTranslationsToPassage(data: unknown): Promise<unknown> {
  if (!data || typeof data !== 'object') return data
  const obj = data as Record<string, unknown>
  const beforeRaw = Array.isArray(obj.before) ? obj.before : []
  const afterRaw = Array.isArray(obj.after) ? obj.after : []

  const inputs = [
    extractPassageInput(obj, 'center'),
    ...beforeRaw.map((item, idx) => extractPassageInput(item, `before-${idx}`)),
    ...afterRaw.map((item, idx) => extractPassageInput(item, `after-${idx}`)),
  ].filter((item): item is NonNullable<typeof item> => item !== null)

  const translations = await translateArabicPassagesToEnglish(inputs)
  if (Object.keys(translations).length === 0) return data

  const enrichOne = (raw: unknown, fallbackId: string) => {
    if (!raw || typeof raw !== 'object') return raw
    const rec = raw as Record<string, unknown>
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim()
        : typeof rec.id === 'number'
          ? String(rec.id)
          : fallbackId
    const t = translations[id]
    return t ? { ...rec, englishText: t.englishText, englishSnippet: t.englishSnippet } : raw
  }

  const center = enrichOne(obj, 'center') as Record<string, unknown>
  return {
    ...center,
    before: beforeRaw.map((item, idx) => enrichOne(item, `before-${idx}`)),
    after: afterRaw.map((item, idx) => enrichOne(item, `after-${idx}`)),
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (!enforceMethod(req, res, ['GET', 'POST'])) return

  const ip = getClientIp(req)
  const limit = checkRateLimit(`qaf:${ip}`, 30, 60_000)
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSeconds))
    sendJson(res, 429, { error: 'Too many requests right now. Please wait a moment.' })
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
    if (result.ok) {
      const translatedData = await attachEnglishTranslationsToPassage(result.data)
      sendJson(res, result.status, { ...result, data: translatedData })
      return
    }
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
  if (result.ok) {
    const translatedData = await attachEnglishTranslationsToSearch(result.data)
    sendJson(res, result.status, { ...result, data: translatedData })
    return
  }
  sendJson(res, result.status, result)
}
