export interface QuranVerseResult {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  source: 'quran-foundation-oauth' | 'quran-com-public' | 'curated-fallback'
  attribution: string
}

interface TokenCache {
  token: string
  expiresAt: number
}

let cachedToken: TokenCache | null = null

const CURATED_VERSES: Record<string, Omit<QuranVerseResult, 'source'>> = {
  '94:7': {
    verseKey: '94:7',
    chapterId: 94,
    verseNumber: 7,
    arabicUthmani: 'فَإِذَا فَرَغْتَ فَانصَبْ',
    translation: 'So when you have finished [your duties], then stand up [for worship].',
    translatorName: 'Sahih International',
    attribution: 'Curated fallback · Verify against Quran.com / trusted tafsir',
  },
  '2:153': {
    verseKey: '2:153',
    chapterId: 2,
    verseNumber: 153,
    arabicUthmani:
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    translation:
      'O you who have believed, seek help through patience and prayer. Indeed, Allah is with the patient.',
    translatorName: 'Sahih International',
    attribution: 'Curated fallback · Verify against Quran.com / trusted tafsir',
  },
  '14:7': {
    verseKey: '14:7',
    chapterId: 14,
    verseNumber: 7,
    arabicUthmani:
      'وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
    translation:
      'And [remember] when your Lord proclaimed, "If you are grateful, I will surely increase you [in favor]; but if you deny, indeed, My punishment is severe."',
    translatorName: 'Sahih International',
    attribution: 'Curated fallback · Verify against Quran.com / trusted tafsir',
  },
  '103:1': {
    verseKey: '103:1',
    chapterId: 103,
    verseNumber: 1,
    arabicUthmani: 'وَالْعَصْرِ',
    translation: 'By time,',
    translatorName: 'Sahih International',
    attribution: 'Curated fallback · Verify against Quran.com / trusted tafsir',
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

function stripHtmlTags(input: string): string {
  return input.replace(/<sup[^>]*>.*?<\/sup>/gi, '').replace(/<[^>]+>/g, '').trim()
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

  return {
    verseKey: verse.verse_key || verseKey,
    chapterId: Number(chapterStr) || 1,
    verseNumber: Number(verseStr) || 1,
    arabicUthmani,
    translation: translationText,
    translatorName: firstTranslation?.resource_name || 'Sahih International',
    source,
    attribution:
      source === 'quran-foundation-oauth'
        ? 'Quran Foundation Content API · Read alongside trusted tafsir'
        : 'Quran.com public v4 API · Read alongside trusted tafsir',
  }
}

export async function fetchQuranVerse(
  verseKey: string,
  translationId = '20'
): Promise<QuranVerseResult | null> {
  const query = `translations=${encodeURIComponent(translationId)}&fields=text_uthmani&translation_fields=resource_name`

  // 1. Prefer authenticated Quran Foundation OAuth2 Content API when credentials are configured
  try {
    const auth = await getOAuthAccessToken()
    if (auth) {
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
        if (mapped) return mapped
      }
    }
  } catch {
    // Fall through to public Quran.com v4 endpoint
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
      if (mapped) return mapped
    }
  } catch {
    // Fall through to curated local fallback
  }

  // 3. Curated offline fallback for core reflection verses
  const fallback = CURATED_VERSES[verseKey]
  if (fallback) {
    return { ...fallback, source: 'curated-fallback' }
  }
  return null
}
