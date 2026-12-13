export interface QuranChapter {
  id: number
  nameArabic: string
  nameSimple: string
  versesCount: number
  revelationPlace: string
}

export interface QuranReaderVerse {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  pageNumber: number
  juzNumber: number
}

interface QuranChaptersResponse {
  chapters?: QuranChapter[]
  error?: string
}

interface QuranChapterResponse {
  chapterId?: number
  verses?: QuranReaderVerse[]
  error?: string
}

async function readJson<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string }
  if (!response.ok) {
    throw new Error(payload.error || 'Could not load Qur’an content right now.')
  }
  return payload
}

export async function fetchQuranChapters(): Promise<QuranChapter[]> {
  const response = await fetch('/api/quran/chapters')
  const payload = await readJson<QuranChaptersResponse>(response)
  if (!payload.chapters || payload.chapters.length !== 114) {
    throw new Error('The Qur’an chapter list is incomplete.')
  }
  return payload.chapters
}

export async function fetchQuranChapter(
  chapterId: number,
  translationId = '20'
): Promise<QuranReaderVerse[]> {
  const params = new URLSearchParams({
    id: String(chapterId),
    translation: translationId,
  })
  const response = await fetch(`/api/quran/chapter?${params.toString()}`)
  const payload = await readJson<QuranChapterResponse>(response)
  if (payload.chapterId !== chapterId || !Array.isArray(payload.verses)) {
    throw new Error('The Qur’an chapter response was incomplete.')
  }
  return payload.verses
}
