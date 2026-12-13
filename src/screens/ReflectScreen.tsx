import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  fetchLiveQuranVerse,
  fetchQafPassageContext,
  LiveQuranVerse,
  QafErrorCode,
  QafPageRef,
  QafPassage,
  searchQafPassages,
  TOPIC_QAF_QUERIES,
  TOPIC_VERSE_KEYS,
} from '../lib/backendApi'
import { QuranReflection, ReflectionTopic } from '../types'

interface ReflectScreenProps {
  reflections: QuranReflection[]
  activeTopic: ReflectionTopic
  onSelectTopic: (topic: ReflectionTopic) => void
  addedTopics: ReflectionTopic[]
  onAddGoalToDay: (reflection: QuranReflection) => void
}

interface PassageContextState {
  loading: boolean
  expanded: boolean
  before: QafPassage[]
  after: QafPassage[]
  error?: string
}

function formatPages(pages: QafPageRef[]): string | null {
  if (!pages.length) return null
  const formatted = pages
    .slice(0, 3)
    .map((p) => {
      if (p.vol && p.page !== undefined) return `Vol. ${p.vol} · p. ${p.page}`
      if (p.page !== undefined) return `p. ${p.page}`
      if (p.vol) return `Vol. ${p.vol}`
      return ''
    })
    .filter(Boolean)
  return formatted.length ? formatted.join(', ') : null
}

export const ReflectScreen: React.FC<ReflectScreenProps> = ({
  reflections,
  activeTopic,
  onSelectTopic,
  addedTopics,
  onAddGoalToDay,
}) => {
  const [liveVerses, setLiveVerses] = useState<Partial<Record<ReflectionTopic, LiveQuranVerse>>>({})
  const [qafQuery, setQafQuery] = useState('')
  const [lastSearchedQuery, setLastSearchedQuery] = useState('')
  const [qafResults, setQafResults] = useState<QafPassage[]>([])
  const [qafLoading, setQafLoading] = useState(false)
  const [qafHasSearched, setQafHasSearched] = useState(false)
  const [qafError, setQafError] = useState<{ code: QafErrorCode; message: string } | null>(null)
  const [contextMap, setContextMap] = useState<Record<string, PassageContextState>>({})

  const current =
    reflections.find((r) => r.topic === activeTopic) ?? reflections[1]
  const isAdded = addedTopics.includes(current.topic)
  const liveVerse = liveVerses[current.topic]
  const topicPrompt = TOPIC_QAF_QUERIES[current.topic]

  useEffect(() => {
    if (liveVerses[current.topic]) return
    const verseKey = TOPIC_VERSE_KEYS[current.topic]
    if (!verseKey) return
    let cancelled = false

    fetchLiveQuranVerse(verseKey).then((verse) => {
      if (!cancelled && verse) {
        setLiveVerses((prev) => ({ ...prev, [current.topic]: verse }))
      }
    })

    return () => {
      cancelled = true
    }
  }, [current.topic, liveVerses])

  const runQafSearch = async (queryText: string) => {
    const trimmed = queryText.trim()
    if (!trimmed || qafLoading) return

    setQafLoading(true)
    setQafError(null)
    setLastSearchedQuery(trimmed)

    const outcome = await searchQafPassages(trimmed, 5)
    setQafHasSearched(true)
    setQafLoading(false)

    if (!outcome.ok) {
      setQafResults([])
      setQafError({ code: outcome.code, message: outcome.error })
      return
    }

    setQafResults(outcome.results)
    setContextMap({})
  }

  const handleQafSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    runQafSearch(qafQuery)
  }

  const handleQuickTopicSearch = () => {
    if (!topicPrompt) return
    setQafQuery(topicPrompt.query)
    runQafSearch(topicPrompt.query)
  }

  const handleToggleContext = async (passageId: string) => {
    const existing = contextMap[passageId]
    if (existing?.loading) return

    if (existing && (existing.before.length > 0 || existing.after.length > 0 || existing.expanded)) {
      setContextMap((prev) => ({
        ...prev,
        [passageId]: { ...existing, expanded: !existing.expanded },
      }))
      return
    }

    setContextMap((prev) => ({
      ...prev,
      [passageId]: {
        loading: true,
        expanded: true,
        before: [],
        after: [],
      },
    }))

    const outcome = await fetchQafPassageContext(passageId, 1)
    if (!outcome.ok) {
      setContextMap((prev) => ({
        ...prev,
        [passageId]: {
          loading: false,
          expanded: true,
          before: [],
          after: [],
          error: outcome.error,
        },
      }))
      return
    }

    setContextMap((prev) => ({
      ...prev,
      [passageId]: {
        loading: false,
        expanded: true,
        before: outcome.before,
        after: outcome.after,
      },
    }))
  }

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header" style={{ marginBottom: 16 }}>
          <div>
            <h1 className="screen-title">Qur&apos;an &amp; reflections</h1>
            <p className="screen-eyebrow" style={{ marginTop: 4, marginBottom: 0 }}>
              Turn timeless guidance into daily goals
            </p>
          </div>
        </header>

        <div className="topic-pills" role="tablist" aria-label="Reflection topics">
          {reflections.map((item) => {
            const isActive = item.topic === activeTopic
            return (
              <button
                key={item.topic}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`topic-pill ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTopic(item.topic)}
              >
                {item.topic}
              </button>
            )
          })}
        </div>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-6">
            <article className="verse-card mb-0">
              <p className="verse-ref">{current.reference}</p>
              {liveVerse?.arabicUthmani && (
                <p
                  lang="ar"
                  dir="rtl"
                  style={{
                    fontFamily: "'Amiri', serif",
                    fontSize: '1.35rem',
                    lineHeight: 1.9,
                    color: '#DAF037',
                    marginBottom: 12,
                  }}
                >
                  {liveVerse.arabicUthmani}
                </p>
              )}
              <blockquote className="verse-quote">
                {liveVerse?.translation || current.meaning}
              </blockquote>
              <p className="verse-note">
                {liveVerse?.attribution || current.disclaimer}
              </p>
            </article>
          </div>

          <div className="col-12 col-lg-6">
            <section className="reflection-block">
              <h2 className="reflection-heading">Reflection</h2>
              <p className="reflection-copy">{current.reflection}</p>
            </section>

            <section className="suggested-goal-card">
              <span className="suggested-label">Suggested daily goal</span>
              <p className="suggested-text">{current.suggestedGoal}</p>
              <button
                type="button"
                className="btn-lime-full"
                style={{ height: 48, marginTop: 4 }}
                onClick={() => onAddGoalToDay(current)}
                disabled={isAdded}
              >
                {isAdded ? (
                  <>
                    <Check size={17} strokeWidth={2.8} />
                    Added to your day
                  </>
                ) : (
                  'Add to my day'
                )}
              </button>
            </section>
          </div>
        </div>

        {/* Classical Islamic Library Search (Qaf API) */}
        <section className="qaf-section" aria-labelledby="qaf-library-heading">
          <div className="qaf-section-header">
            <div className="qaf-heading-group">
              <span className="qaf-icon-badge" aria-hidden="true">
                <BookOpen size={17} strokeWidth={2.2} />
              </span>
              <div>
                <h2 id="qaf-library-heading" className="qaf-title">
                  Classical library
                </h2>
                <p className="qaf-subtitle">
                  Search 8,000+ Arabic tafsir, hadith, and fiqh works via Qaf
                </p>
              </div>
            </div>
          </div>

          <form className="qaf-search-form" onSubmit={handleQafSubmit}>
            <div className="qaf-input-wrap">
              <Search size={16} className="qaf-input-icon" aria-hidden="true" />
              <input
                type="text"
                className="qaf-search-input"
                placeholder="Search Arabic verse, tafsir, or keyword…"
                value={qafQuery}
                onChange={(e) => setQafQuery(e.target.value)}
                disabled={qafLoading}
                aria-label="Search classical library"
              />
              {qafQuery && !qafLoading && (
                <button
                  type="button"
                  className="qaf-clear-btn"
                  onClick={() => setQafQuery('')}
                  aria-label="Clear search query"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="qaf-search-btn"
              disabled={qafLoading || !qafQuery.trim()}
            >
              {qafLoading ? (
                <>
                  <Loader2 size={15} className="qaf-spin" />
                  Searching
                </>
              ) : (
                'Search'
              )}
            </button>
          </form>

          {topicPrompt && (
            <div className="qaf-quick-row">
              <button
                type="button"
                className="qaf-quick-chip"
                onClick={handleQuickTopicSearch}
                disabled={qafLoading}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{topicPrompt.label}</span>
              </button>
            </div>
          )}

          {qafLoading && (
            <div className="qaf-status-card" role="status" aria-live="polite">
              <Loader2 size={18} className="qaf-spin qaf-status-icon" />
              <div>
                <p className="qaf-status-title">Searching Qaf library…</p>
                <p className="qaf-status-copy">
                  Looking up classical tafsir and scholarly passages.
                </p>
              </div>
            </div>
          )}

          {!qafLoading && qafError && (
            <div
              className={`qaf-status-card ${
                qafError.code === 'unconfigured' ? 'qaf-status-info' : 'qaf-status-warn'
              }`}
              role="status"
              aria-live="polite"
            >
              <AlertCircle size={18} className="qaf-status-icon" />
              <div className="qaf-status-body">
                <p className="qaf-status-title">
                  {qafError.code === 'unconfigured'
                    ? 'Qaf library key not configured yet'
                    : qafError.code === 'rate_limited'
                      ? 'Qaf rate limit reached'
                      : 'Unable to load Qaf results'}
                </p>
                <p className="qaf-status-copy">{qafError.message}</p>
                <div className="qaf-status-actions">
                  {qafError.code === 'unconfigured' ? (
                    <a
                      href="https://qaf.ai"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="qaf-ext-link"
                    >
                      Get a free Qaf API key
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    lastSearchedQuery && (
                      <button
                        type="button"
                        className="qaf-retry-btn"
                        onClick={() => runQafSearch(lastSearchedQuery)}
                      >
                        Try again
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {!qafLoading && !qafError && qafHasSearched && qafResults.length === 0 && (
            <div className="qaf-status-card" role="status" aria-live="polite">
              <BookOpen size={18} className="qaf-status-icon" />
              <div>
                <p className="qaf-status-title">No matching passages found</p>
                <p className="qaf-status-copy">
                  Try a shorter Arabic phrase or tap the topic suggestion above.
                </p>
              </div>
            </div>
          )}

          {!qafLoading && qafResults.length > 0 && (
            <div className="qaf-results-list" aria-live="polite">
              {qafResults.map((passage) => {
                const bookTitle =
                  passage.book?.titleArabic ||
                  passage.book?.title ||
                  passage.title ||
                  'Classical work'
                const bookSecondary =
                  passage.book?.titleArabic &&
                  passage.book?.title &&
                  passage.book.title !== passage.book.titleArabic
                    ? passage.book.title
                    : null
                const authorName = passage.author?.nameArabic || passage.author?.name || null
                const pageRef = formatPages(passage.pages)
                const ctx = contextMap[passage.id]

                return (
                  <article key={passage.id} className="qaf-result-card">
                    <header className="qaf-result-meta">
                      <div className="qaf-result-headings">
                        <h3 className="qaf-book-title" dir="auto">
                          {bookTitle}
                        </h3>
                        {bookSecondary && (
                          <p className="qaf-book-secondary">{bookSecondary}</p>
                        )}
                        {authorName && (
                          <p className="qaf-author-name" dir="auto">
                            {authorName}
                          </p>
                        )}
                      </div>
                      {pageRef && <span className="qaf-page-badge">{pageRef}</span>}
                    </header>

                    {ctx?.expanded && ctx.before.length > 0 && (
                      <div className="qaf-context-block">
                        <span className="qaf-context-label">Preceding passage</span>
                        {ctx.before.map((item) => (
                          <p key={item.id} className="qaf-arabic-text qaf-arabic-context" lang="ar" dir="rtl">
                            {item.text}
                          </p>
                        ))}
                      </div>
                    )}

                    <p className="qaf-arabic-text" lang="ar" dir="rtl">
                      {passage.text}
                    </p>

                    {ctx?.expanded && ctx.after.length > 0 && (
                      <div className="qaf-context-block">
                        <span className="qaf-context-label">Following passage</span>
                        {ctx.after.map((item) => (
                          <p key={item.id} className="qaf-arabic-text qaf-arabic-context" lang="ar" dir="rtl">
                            {item.text}
                          </p>
                        ))}
                      </div>
                    )}

                    {ctx?.expanded && ctx.error && (
                      <p className="qaf-context-error" role="status">
                        {ctx.error}
                      </p>
                    )}

                    {ctx?.expanded &&
                      !ctx.loading &&
                      !ctx.error &&
                      ctx.before.length === 0 &&
                      ctx.after.length === 0 && (
                        <p className="qaf-context-empty">
                          No additional surrounding passages returned for this excerpt.
                        </p>
                      )}

                    <footer className="qaf-result-footer">
                      <button
                        type="button"
                        className="qaf-context-btn"
                        onClick={() => handleToggleContext(passage.id)}
                        disabled={Boolean(ctx?.loading)}
                        aria-expanded={Boolean(ctx?.expanded)}
                      >
                        {ctx?.loading ? (
                          <>
                            <Loader2 size={13} className="qaf-spin" />
                            Loading context…
                          </>
                        ) : ctx?.expanded ? (
                          <>
                            <ChevronUp size={14} />
                            Hide context
                          </>
                        ) : (
                          <>
                            <ChevronDown size={14} />
                            Read surrounding context
                          </>
                        )}
                      </button>

                      <div className="qaf-links-group">
                        {passage.url && (
                          <a
                            href={passage.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="qaf-ext-link"
                          >
                            Qaf
                            <ExternalLink size={12} />
                          </a>
                        )}
                        {passage.turathUrl && (
                          <a
                            href={passage.turathUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="qaf-ext-link"
                          >
                            Turath
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </footer>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
