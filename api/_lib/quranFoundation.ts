export interface QuranTafsirResult {
  sourceName: string
  heading?: string
  snippet: string
  fullText: string
}

export interface QuranVerseResult {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  source: 'quran-foundation-oauth' | 'quran-com-public' | 'curated-fallback'
  attribution: string
  tafsir?: QuranTafsirResult
}

export interface QuranChapterResult {
  id: number
  nameArabic: string
  nameSimple: string
  versesCount: number
  revelationPlace: string
}

export interface QuranReaderVerseResult {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  pageNumber: number
  juzNumber: number
}

interface TokenCache {
  token: string
  expiresAt: number
}

let cachedToken: TokenCache | null = null
let cachedChapters:
  | { expiresAt: number; value: QuranChapterResult[] }
  | null = null
const cachedChaptersById = new Map<
  string,
  { expiresAt: number; value: QuranReaderVerseResult[] }
>()

const CURATED_TAFSIR: Record<string, QuranTafsirResult> = {
  '94:7': {
    sourceName: 'Ibn Kathir (Abridged)',
    heading: 'Steadiness After Every Effort',
    snippet:
      'When you complete your daily obligations and worldly responsibilities, turn your heart back to worship, dua, and sincere devotion to Allah.',
    fullText:
      'When you complete your daily obligations and worldly responsibilities, turn your heart back to worship, dua, and sincere devotion to Allah. Classical commentators explain that finishing one good task is an invitation to renew your intention and step calmly into the next act of obedience rather than drifting into distraction.',
  },
  '2:153': {
    sourceName: 'Ibn Kathir (Abridged)',
    heading: 'The Virtue of Patience and Prayer',
    snippet:
      'Allah guides the believer to meet every moment with two anchors: patience through hardship and gratitude in ease, strengthened by turning to prayer.',
    fullText:
      'Allah guides the believer to meet every moment with two anchors: patience through hardship and gratitude in ease, strengthened by turning to prayer. The Prophet (peace be upon him) would turn to salah whenever a heavy matter arose, because prayer brings calm and clarity to the heart, and Allah promises His special support to those who remain patient.',
  },
  '14:7': {
    sourceName: 'Ibn Kathir (Abridged)',
    heading: 'Gratitude Brings Increase',
    snippet:
      'Whenever a believer recognizes Allah’s blessings and responds with gratitude in heart, speech, and action, Allah promises to increase those favors.',
    fullText:
      'Whenever a believer recognizes Allah’s blessings and responds with gratitude in heart, speech, and action, Allah promises to increase those favors. True gratitude is not only saying Alhamdulillah, but using the time, health, and abilities you have been given in ways that are meaningful and pleasing to Him.',
  },
  '103:1': {
    sourceName: 'Ibn Kathir (Abridged)',
    heading: 'The Value of Time',
    snippet:
      'Allah swears by time to remind us how quickly life passes. Humanity protects itself from loss through faith, sincere righteous deeds, and encouraging one another toward truth and patience.',
    fullText:
      'Allah swears by time to remind us how quickly life passes. Humanity protects itself from loss through faith, sincere righteous deeds, and encouraging one another toward truth and patience. Imam al-Shafi’i remarked that if people reflected deeply on this brief surah alone, it would be enough to guide how they spend their days.',
  },
}

const CURATED_VERSES: Record<string, Omit<QuranVerseResult, 'source'>> = {
  '94:7': {
    verseKey: '94:7',
    chapterId: 94,
    verseNumber: 7,
    arabicUthmani: 'فَإِذَا فَرَغْتَ فَانصَبْ',
    translation: 'So when you have finished [your duties], then stand up [for worship].',
    translatorName: 'Saheeh International',
    attribution: 'Saheeh International',
  },
  '2:153': {
    verseKey: '2:153',
    chapterId: 2,
    verseNumber: 153,
    arabicUthmani:
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translation:
      'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    translatorName: 'Saheeh International',
    attribution: 'Saheeh International',
  },
  '14:7': {
    verseKey: '14:7',
    chapterId: 14,
    verseNumber: 7,
    arabicUthmani:
      'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
    translation:
      'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe."',
    translatorName: 'Saheeh International',
    attribution: 'Saheeh International',
  },
  '103:1': {
    verseKey: '103:1',
    chapterId: 103,
    verseNumber: 1,
    arabicUthmani: 'وَالْعَصْرِ',
    translation: 'By time,',
    translatorName: 'Saheeh International',
    attribution: 'Saheeh International',
  },
}

export function getQuranFoundationConfig() {
  const clientId = (process.env.QURAN_FOUNDATION_CLIENT_ID || '').trim()
  const clientSecret = (process.env.QURAN_FOUNDATION_CLIENT_SECRET || '').trim()
  const env = (process.env.QURAN_FOUNDATION_ENV || 'production').toLowerCase()
  const isPrelive = env === 'prelive' || env === 'sandbox'

  return {
    clientId,
    clientSecret,
    oauthConfigured: Boolean(clientId && clientSecret),
    tokenUrl: isPrelive
      ? 'https://prelive-oauth2.quran.foundation/oauth2/token'
      : 'https://oauth2.quran.foundation/oauth2/token',
    apiBaseUrl: isPrelive
      ? 'https://apis-prelive.quran.foundation/content/api/v4'
      : 'https://apis.quran.foundation/content/api/v4',
  }
}

async function getOAuthAccessToken(): Promise<{ token: string; clientId: string; apiBaseUrl: string } | null> {
  const cfg = getQuranFoundationConfig()
  if (!cfg.oauthConfigured) return null

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return { token: cachedToken.token, clientId: cfg.clientId, apiBaseUrl: cfg.apiBaseUrl }
  }

  const basic = Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')
  const res = await fetch(cfg.tokenUrl, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      scope: 'content',
    }),
  })

  if (!res.ok) return null

  const data = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!data.access_token) return null

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  }

  return { token: cachedToken.token, clientId: cfg.clientId, apiBaseUrl: cfg.apiBaseUrl }
}

import { buildEnglishSnippet, translateArabicPassagesToEnglish } from './aiProvider.js'

interface QuranContentTarget {
  url: string
  headers: Record<string, string>
}

async function fetchQuranContent(path: string): Promise<unknown> {
  const targets: QuranContentTarget[] = []
  const auth = await getOAuthAccessToken().catch(() => null)

  if (auth) {
    targets.push({
      url: `${auth.apiBaseUrl}${path}`,
      headers: {
        'x-auth-token': auth.token,
        'x-client-id': auth.clientId,
        Accept: 'application/json',
      },
    })
  }

  targets.push({
    url: `https://api.quran.com/api/v4${path}`,
    headers: { Accept: 'application/json' },
  })

  for (const target of targets) {
    try {
      const response = await fetch(target.url, { headers: target.headers })
      if (!response.ok) continue
      return await response.json()
    } catch {
      // Try the next public or authenticated Quran Foundation endpoint.
    }
  }

  throw new Error('Qur’an content is unavailable right now.')
}

interface QuranChaptersApiResponse {
  chapters?: Array<{
    id?: number
    name_arabic?: string
    name_simple?: string
    verses_count?: number
    revelation_place?: string
  }>
}

interface QuranChapterVersesApiResponse {
  verses?: Array<{
    verse_key?: string
    verse_number?: number
    text_uthmani?: string
    page_number?: number
    juz_number?: number
    translations?: Array<{ text?: string; resource_name?: string }>
  }>
}

export async function fetchQuranChapters(): Promise<QuranChapterResult[]> {
  if (cachedChapters && cachedChapters.expiresAt > Date.now()) {
    return cachedChapters.value
  }

  const payload = (await fetchQuranContent('/chapters?language=en')) as QuranChaptersApiResponse
  const chapters = (payload.chapters ?? [])
    .map((chapter): QuranChapterResult | null => {
      if (
        typeof chapter.id !== 'number' ||
        typeof chapter.name_simple !== 'string' ||
        typeof chapter.name_arabic !== 'string' ||
        typeof chapter.verses_count !== 'number'
      ) {
        return null
      }
      return {
        id: chapter.id,
        nameArabic: chapter.name_arabic,
        nameSimple: chapter.name_simple,
        versesCount: chapter.verses_count,
        revelationPlace: chapter.revelation_place ?? '',
      }
    })
    .filter((chapter): chapter is QuranChapterResult => chapter !== null)
    .sort((a, b) => a.id - b.id)

  if (chapters.length !== 114) {
    throw new Error('Qur’an chapter list was incomplete.')
  }

  cachedChapters = {
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    value: chapters,
  }
  return chapters
}

export async function fetchQuranChapter(
  chapterId: number,
  translationId = '20'
): Promise<QuranReaderVerseResult[]> {
  const cacheKey = `${chapterId}:${translationId}`
  const cached = cachedChaptersById.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value
  }

  const chapters = await fetchQuranChapters()
  const chapter = chapters.find((item) => item.id === chapterId)
  if (!chapter) throw new Error('That Qur’an chapter does not exist.')

  const perPage = 50
  const pageCount = Math.ceil(chapter.versesCount / perPage)
  const verses: QuranReaderVerseResult[] = []

  for (let page = 1; page <= pageCount; page += 1) {
    const params = new URLSearchParams({
      language: 'en',
      words: 'false',
      translations: translationId,
      fields: 'text_uthmani,page_number,juz_number',
      translation_fields: 'resource_name',
      page: String(page),
      per_page: String(perPage),
    })
    const payload = (await fetchQuranContent(
      `/verses/by_chapter/${chapterId}?${params.toString()}`
    )) as QuranChapterVersesApiResponse

    for (const verse of payload.verses ?? []) {
      const verseKey = verse.verse_key
      const verseNumber =
        typeof verse.verse_number === 'number'
          ? verse.verse_number
          : Number(verseKey?.split(':')[1])
      const arabicUthmani = verse.text_uthmani?.trim() ?? ''
      if (!verseKey || !Number.isInteger(verseNumber) || !arabicUthmani) continue

      const firstTranslation = verse.translations?.[0]
      verses.push({
        verseKey,
        chapterId,
        verseNumber,
        arabicUthmani,
        translation: firstTranslation?.text ? stripHtmlTags(firstTranslation.text) : '',
        translatorName: firstTranslation?.resource_name ?? 'Saheeh International',
        pageNumber: typeof verse.page_number === 'number' ? verse.page_number : 0,
        juzNumber: typeof verse.juz_number === 'number' ? verse.juz_number : 0,
      })
    }
  }

  verses.sort((a, b) => a.verseNumber - b.verseNumber)
  if (verses.length !== chapter.versesCount) {
    throw new Error(`Could not load every verse of Surah ${chapter.nameSimple}.`)
  }

  cachedChaptersById.set(cacheKey, {
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    value: verses,
  })
  return verses
}

function stripHtmlTags(input: string): string {
  return input
    .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function isMostlyArabic(text: string): boolean {
  const arabicChars = (text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g) || []).length
  const latinChars = (text.match(/[A-Za-z]/g) || []).length
  return arabicChars > 8 && arabicChars > latinChars
}

function parseTafsirHtml(rawHtml: string, sourceName: string): QuranTafsirResult | null {
  const headingMatch = rawHtml.match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i)
  const heading = headingMatch ? stripHtmlTags(headingMatch[1]) : undefined

  const withoutHeadings = rawHtml.replace(/<h[1-4][^>]*>[\s\S]*?<\/h[1-4]>/gi, '\n')
  const rawBlocks = withoutHeadings
    .split(/<\/p>|<br\s*\/?>|\n+/i)
    .map((block) => stripHtmlTags(block))
    .filter((block) => block.length > 0)

  // Keep English paragraphs; drop standalone Arabic-only blocks since the Qur'an verse is already shown in Arabic
  const englishBlocks = rawBlocks
    .filter((block) => !isMostlyArabic(block))
    .map((block) =>
      // Strip inline Arabic guillemet quotes if surrounded by English
      block.replace(/«[\u0600-\u06FF\s\u064B-\u065F،؛؟.,!0-9-]+»/g, '').replace(/\s+/g, ' ').trim()
    )
    .filter((block) => block.length > 15)

  const fullText = englishBlocks.join('\n\n').trim()
  if (!fullText) return null

  return {
    sourceName,
    heading: heading || undefined,
    snippet: buildEnglishSnippet(englishBlocks[0] || fullText, 230),
    fullText: fullText.slice(0, 2600),
  }
}

interface TafsirApiResponse {
  tafsir?: {
    text?: string
    resource_name?: string
    translated_name?: { name?: string }
  }
}

async function fetchEnglishTafsir(
  verseKey: string,
  auth: { token: string; clientId: string; apiBaseUrl: string } | null
): Promise<QuranTafsirResult | undefined> {
  const urls: Array<{ url: string; headers: Record<string, string> }> = []
  if (auth) {
    urls.push({
      url: `${auth.apiBaseUrl}/tafsirs/169/by_ayah/${encodeURIComponent(verseKey)}`,
      headers: {
        'x-auth-token': auth.token,
        'x-client-id': auth.clientId,
        Accept: 'application/json',
      },
    })
  }
  urls.push({
    url: `https://api.quran.com/api/v4/tafsirs/169/by_ayah/${encodeURIComponent(verseKey)}`,
    headers: { Accept: 'application/json' },
  })

  for (const target of urls) {
    try {
      const res = await fetch(target.url, { headers: target.headers })
      if (!res.ok) continue
      const payload = (await res.json()) as TafsirApiResponse
      const rawText = payload.tafsir?.text || ''
      const sourceName =
        payload.tafsir?.translated_name?.name ||
        payload.tafsir?.resource_name ||
        'Ibn Kathir (Abridged)'

      if (!rawText.trim()) continue

      const parsed = parseTafsirHtml(rawText, sourceName)
      if (parsed) return parsed

      // If tafsir returned only Arabic with no English translation, auto-translate via AI API
      const plain = stripHtmlTags(rawText)
      if (plain && isMostlyArabic(plain)) {
        const translated = await translateArabicPassagesToEnglish([
          { id: verseKey, text: plain, bookTitle: sourceName },
        ])
        if (translated[verseKey]) {
          return {
            sourceName,
            snippet: translated[verseKey].englishSnippet,
            fullText: translated[verseKey].englishText,
          }
        }
      }
    } catch {
      // Try next source
    }
  }

  return CURATED_TAFSIR[verseKey]
}

interface VerseApiResponse {
  verse?: {
    verse_key?: string
    text_uthmani?: string
    translations?: Array<{ text?: string; resource_name?: string }>
  }
}

function mapVerseResponse(
  verseKey: string,
  payload: VerseApiResponse,
  source: 'quran-foundation-oauth' | 'quran-com-public'
): QuranVerseResult | null {
  const verse = payload.verse
  if (!verse) return null

  const [chapterStr, verseStr] = (verse.verse_key || verseKey).split(':')
  const firstTranslation = verse.translations?.[0]
  const translationText = firstTranslation?.text ? stripHtmlTags(firstTranslation.text) : ''
  const arabicUthmani = (verse.text_uthmani || '').trim()

  if (!arabicUthmani && !translationText) return null

  const translatorName = firstTranslation?.resource_name || 'Saheeh International'

  return {
    verseKey: verse.verse_key || verseKey,
    chapterId: Number(chapterStr) || 1,
    verseNumber: Number(verseStr) || 1,
    arabicUthmani,
    translation: translationText,
    translatorName,
    source,
    attribution: translatorName,
  }
}

export async function fetchQuranVerse(
  verseKey: string,
  translationId = '20'
): Promise<QuranVerseResult | null> {
  const query = `translations=${encodeURIComponent(translationId)}&fields=text_uthmani&translation_fields=resource_name`

  let auth: { token: string; clientId: string; apiBaseUrl: string } | null = null
  try {
    auth = await getOAuthAccessToken()
  } catch {
    auth = null
  }

  const tafsirPromise = fetchEnglishTafsir(verseKey, auth)

  // 1. Prefer authenticated Quran Foundation OAuth2 Content API when credentials are configured
  if (auth) {
    try {
      const res = await fetch(
        `${auth.apiBaseUrl}/verses/by_key/${encodeURIComponent(verseKey)}?${query}`,
        {
          headers: {
            'x-auth-token': auth.token,
            'x-client-id': auth.clientId,
            Accept: 'application/json',
          },
        }
      )
      if (res.ok) {
        const mapped = mapVerseResponse(
          verseKey,
          (await res.json()) as VerseApiResponse,
          'quran-foundation-oauth'
        )
        if (mapped) {
          mapped.tafsir = await tafsirPromise
          return mapped
        }
      }
    } catch {
      // Fall through to public Quran.com v4 endpoint
    }
  }

  // 2. Fallback to public Quran.com v4 API (same Quran Foundation data model)
  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/verses/by_key/${encodeURIComponent(verseKey)}?${query}`,
      { headers: { Accept: 'application/json' } }
    )
    if (res.ok) {
      const mapped = mapVerseResponse(
        verseKey,
        (await res.json()) as VerseApiResponse,
        'quran-com-public'
      )
      if (mapped) {
        mapped.tafsir = await tafsirPromise
        return mapped
      }
    }
  } catch {
    // Fall through to curated local fallback
  }

  // 3. Curated offline fallback for core reflection verses
  const fallback = CURATED_VERSES[verseKey]
  if (fallback) {
    return {
      ...fallback,
      source: 'curated-fallback',
      tafsir: (await tafsirPromise) || CURATED_TAFSIR[verseKey],
    }
  }
  return null
}

const ARABIC_TAFSIR_IDS = new Set(['14', '15', '16', '90', '91', '93', '94'])

export interface TafsirEditionPayload {
  verseKey: string
  tafsirId: number
  resourceName: string
  language: 'en' | 'ar'
  paragraphs: string[]
  source: 'quran-foundation-oauth' | 'quran-com-public' | 'curated-fallback'
  attribution: string
}

export async function fetchQuranTafsir(
  verseKey: string,
  tafsirId = '169'
): Promise<TafsirEditionPayload | null> {
  const isArabic = ARABIC_TAFSIR_IDS.has(tafsirId)
  let auth: { token: string; clientId: string; apiBaseUrl: string } | null = null
  try {
    auth = await getOAuthAccessToken()
  } catch {
    auth = null
  }

  const targets: Array<{ url: string; headers: Record<string, string>; source: 'quran-foundation-oauth' | 'quran-com-public' }> = []
  if (auth) {
    targets.push({
      url: `${auth.apiBaseUrl}/tafsirs/${encodeURIComponent(tafsirId)}/by_ayah/${encodeURIComponent(verseKey)}`,
      headers: {
        'x-auth-token': auth.token,
        'x-client-id': auth.clientId,
        Accept: 'application/json',
      },
      source: 'quran-foundation-oauth',
    })
  }
  targets.push({
    url: `https://api.quran.com/api/v4/tafsirs/${encodeURIComponent(tafsirId)}/by_ayah/${encodeURIComponent(verseKey)}`,
    headers: { Accept: 'application/json' },
    source: 'quran-com-public',
  })

  for (const target of targets) {
    try {
      const res = await fetch(target.url, { headers: target.headers })
      if (!res.ok) continue
      const payload = (await res.json()) as TafsirApiResponse
      const rawText = payload.tafsir?.text || ''
      if (!rawText.trim()) continue

      const resourceName =
        payload.tafsir?.translated_name?.name ||
        payload.tafsir?.resource_name ||
        'Tafsir Ibn Kathir (Abridged)'

      const paragraphs = rawText
        .replace(/<\/?(p|div|h1|h2|h3|h4|h5|h6|li|blockquote|br)\b[^>]*>/gi, '\n')
        .replace(/<sup[^>]*>.*?<\/sup>/gi, '')
        .replace(/<[^>]+>/g, '')
        .split(/\n+/)
        .map((line) => line.replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim())
        .filter((line) => line.length > 0)

      if (!paragraphs.length) continue

      return {
        verseKey,
        tafsirId: Number(tafsirId) || 169,
        resourceName,
        language: isArabic ? 'ar' : 'en',
        paragraphs,
        source: target.source,
        attribution:
          target.source === 'quran-foundation-oauth'
            ? 'Quran Foundation Content API'
            : 'Quran.com v4 Tafsir API',
      }
    } catch {
      // Try next source
    }
  }

  const curated = CURATED_TAFSIR[verseKey]
  if (curated) {
    return {
      verseKey,
      tafsirId: Number(tafsirId) || 169,
      resourceName: curated.sourceName,
      language: 'en',
      paragraphs: [curated.fullText],
      source: 'curated-fallback',
      attribution: 'Curated fallback · Verify against Quran.com',
    }
  }

  return null
}
