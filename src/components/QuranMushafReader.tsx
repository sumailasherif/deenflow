import React, { useEffect } from 'react'
import { BookOpen, Check, ChevronDown, RotateCw } from 'lucide-react'

export interface QuranMushafChapter {
  id: number
  nameArabic: string
  nameSimple: string
  versesCount: number
  revelationPlace: string
}

export interface QuranMushafVerse {
  verseKey: string
  chapterId: number
  verseNumber: number
  arabicUthmani: string
  translation: string
  translatorName: string
  pageNumber: number
  juzNumber: number
}

export interface QuranMushafReaderProps {
  chapters: QuranMushafChapter[]
  selectedChapterId: number
  verses: QuranMushafVerse[]
  loading: boolean
  error: string | null
  chaptersLoading: boolean
  focusVerseKey: string
  completedVerseKeys: string[]
  translationVisible: boolean
  onSelectChapter: (chapterId: number) => void
  onMarkVerseRead: (verseKey: string) => void
  onToggleTranslation: () => void
  onRetry: () => void
}

export const QuranMushafReader: React.FC<QuranMushafReaderProps> = ({
  chapters,
  selectedChapterId,
  verses,
  loading,
  error,
  chaptersLoading,
  focusVerseKey,
  completedVerseKeys,
  translationVisible,
  onSelectChapter,
  onMarkVerseRead,
  onToggleTranslation,
  onRetry,
}) => {
  const selectedChapter = chapters.find((chapter) => chapter.id === selectedChapterId)
  const chapterVerses = verses
    .filter((verse) => verse.chapterId === selectedChapterId)
    .sort((a, b) => a.verseNumber - b.verseNumber)
  const completed = new Set(completedVerseKeys)
  const completedCount = chapterVerses.filter((verse) => completed.has(verse.verseKey)).length

  useEffect(() => {
    if (!focusVerseKey || loading || chaptersLoading || chapterVerses.length === 0) return
    const verseElement = document.getElementById(`mushaf-verse-${focusVerseKey}`)
    verseElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [chapterVerses.length, chaptersLoading, focusVerseKey, loading])

  return (
    <section className="mushaf-reader" aria-label="Full Qur'an reader">
      <header className="mushaf-reader-head">
        <div className="mushaf-reader-heading">
          <span className="mushaf-reader-mark" aria-hidden="true">
            <BookOpen size={18} strokeWidth={1.8} />
          </span>
          <div>
            <p className="mushaf-reader-kicker">Mushaf</p>
            <h2 className="mushaf-reader-title">Read the Qur&apos;an</h2>
          </div>
        </div>
        <button
          type="button"
          className={`mushaf-translation-toggle ${translationVisible ? 'is-on' : ''}`}
          onClick={onToggleTranslation}
          aria-pressed={translationVisible}
        >
          <span className="mushaf-toggle-track" aria-hidden="true">
            <span />
          </span>
          <span>Translation</span>
        </button>
      </header>

      {chaptersLoading && chapters.length === 0 ? (
        <div className="mushaf-state-card" role="status" aria-live="polite">
          <BookOpen size={22} aria-hidden="true" />
          <p>Loading all 114 chapters…</p>
        </div>
      ) : chapters.length > 0 ? (
        <>
          <div className="mushaf-chapter-picker">
            <label htmlFor="mushaf-chapter-select">Chapter</label>
            <div className="mushaf-select-wrap">
              <select
                id="mushaf-chapter-select"
                value={selectedChapterId}
                onChange={(event) => onSelectChapter(Number(event.target.value))}
                aria-label="Choose a Qur'an chapter"
              >
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.id}. {chapter.nameSimple}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </div>
          </div>

          {selectedChapter ? (
            <div className="mushaf-chapter-banner">
              <span className="mushaf-chapter-number">
                {String(selectedChapter.id).padStart(3, '0')}
              </span>
              <div className="mushaf-chapter-name">
                <h3>{selectedChapter.nameSimple}</h3>
                <p>
                  {selectedChapter.versesCount} verses
                  <span aria-hidden="true"> · </span>
                  {selectedChapter.revelationPlace}
                </p>
              </div>
              <p className="mushaf-chapter-arabic" lang="ar" dir="rtl">
                {selectedChapter.nameArabic}
              </p>
            </div>
          ) : (
            <div className="mushaf-state-card" role="status">
              <BookOpen size={22} aria-hidden="true" />
              <p>Choose a chapter to begin reading.</p>
            </div>
          )}
        </>
      ) : (
        <div className="mushaf-state-card" role="status">
          <BookOpen size={22} aria-hidden="true" />
          <p>Chapter information is not available yet.</p>
        </div>
      )}

      {loading ? (
        <div className="mushaf-loading" aria-label="Loading verses" aria-busy="true">
          <div className="mushaf-skeleton mushaf-skeleton-short" />
          <div className="mushaf-skeleton mushaf-skeleton-arabic" />
          <div className="mushaf-skeleton mushaf-skeleton-translation" />
          <div className="mushaf-skeleton mushaf-skeleton-arabic" />
          <div className="mushaf-skeleton mushaf-skeleton-translation" />
        </div>
      ) : error ? (
        <div className="mushaf-state-card mushaf-error-card" role="alert">
          <div>
            <strong>Verses could not be loaded</strong>
            <p>{error}</p>
          </div>
          <button type="button" className="mushaf-retry-btn" onClick={onRetry}>
            <RotateCw size={15} aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      ) : !selectedChapter ? null : chapterVerses.length === 0 ? (
        <div className="mushaf-state-card" role="status">
          <BookOpen size={22} aria-hidden="true" />
          <p>No verses are available for this chapter right now.</p>
        </div>
      ) : (
        <>
          <div className="mushaf-reading-summary" aria-live="polite">
            <span>Reading progress</span>
            <span>
              {completedCount} of {chapterVerses.length} read
            </span>
          </div>
          <div className="mushaf-verse-list">
            {chapterVerses.map((verse) => {
              const isCompleted = completed.has(verse.verseKey)
              return (
                <article
                  className={`mushaf-verse ${isCompleted ? 'is-completed' : ''}`}
                  key={verse.verseKey}
                  aria-labelledby={`mushaf-verse-${verse.verseKey}`}
                >
                  <div className="mushaf-verse-meta">
                    <span className="mushaf-verse-reference" id={`mushaf-verse-${verse.verseKey}`}>
                      {verse.verseKey}
                    </span>
                    <span className="mushaf-verse-location">
                      Juz {verse.juzNumber} <span aria-hidden="true">·</span> Page {verse.pageNumber}
                    </span>
                  </div>
                  <p className="mushaf-verse-arabic" lang="ar" dir="rtl">
                    {verse.arabicUthmani}
                  </p>
                  {translationVisible && (
                    <div className="mushaf-verse-translation">
                      <p>{verse.translation}</p>
                      <span>{verse.translatorName}</span>
                    </div>
                  )}
                  <div className="mushaf-verse-actions">
                    <button
                      type="button"
                      className="mushaf-read-btn"
                      onClick={() => onMarkVerseRead(verse.verseKey)}
                      disabled={isCompleted}
                      aria-label={
                        isCompleted
                          ? `Verse ${verse.verseKey} marked as read`
                          : `Mark verse ${verse.verseKey} as read`
                      }
                    >
                      <span className="mushaf-read-check" aria-hidden="true">
                        <Check size={14} strokeWidth={2.5} />
                      </span>
                      {isCompleted ? 'Read' : 'Mark as read'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default QuranMushafReader
