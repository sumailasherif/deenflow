import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  Search,
  X,
} from 'lucide-react'
import { GuideCompassIcon, QuranIcon } from '../components/DeenflowIcons'
import { QuranStatsPanel } from '../components/QuranStatsPanel'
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
  dailyPageGoal: number
  pagesReadToday: number
  versesReadToday: number
  hasanat: number
  onEarnHasanat: (amount: number, versesDelta?: number, label?: string) => void
}

interface SavedReflectionNote {
  id: string
  topic: ReflectionTopic
  reference: string
  text: string
  savedAt: string
}

const REFLECTION_NOTES_KEY = 'deenflow.personalReflections.v1'

const READING_LEVELS = [
  { id: 'lvl1', label: 'Lvl 01 · First Steps', minutes: 2, reward: 300 },
  { id: 'lvl4', label: 'Lvl 04 · Steady Flow', minutes: 5, reward: 650 },
  { id: 'lvl10', label: 'Lvl 10 · Deep Immersion', minutes: 10, reward: 1200 },
]

function formatTimer(totalSec: number): string {
  const safe = Math.max(0, totalSec)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function formatHasanatCount(val: number): string {
  return val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val)
}

const FALLBACK_ARABIC: Record<ReflectionTopic, string> = {
  Discipline: 'فَإِذَا فَرَغْتَ فَانصَبْ ۝ وَإِلَىٰ رَبِّكَ فَارْغَب',
  Patience: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
  Gratitude: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
  Time: 'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ',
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

function trimSnippet(text: string, maxChars = 220): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= maxChars) return clean
  const slice = clean.slice(0, maxChars)
  const lastSentence = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('! '), slice.lastIndexOf('? '))
  if (lastSentence >= Math.floor(maxChars * 0.55)) {
    return slice.slice(0, lastSentence + 1).trim()
  }
  const lastSpace = slice.lastIndexOf(' ')
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\-–—]+$/, '').trim()}…`
}

export const ReflectScreen: React.FC<ReflectScreenProps> = ({
  reflections,
  activeTopic,
  onSelectTopic,
  addedTopics,
  onAddGoalToDay,
  dailyPageGoal,
  pagesReadToday,
  versesReadToday,
  hasanat,
  onEarnHasanat,
}) => {
  const [activeView, setActiveView] = useState<'read' | 'stats'>('read')
  const [liveVerses, setLiveVerses] = useState<Partial<Record<ReflectionTopic, LiveQuranVerse>>>({})
  const [verseTafsirExpanded, setVerseTafsirExpanded] = useState(false)
  const [qafQuery, setQafQuery] = useState('')
  const [lastSearchedQuery, setLastSearchedQuery] = useState('')
  const [qafResults, setQafResults] = useState<QafPassage[]>([])
  const [qafLoading, setQafLoading] = useState(false)
  const [qafHasSearched, setQafHasSearched] = useState(false)
  const [qafError, setQafError] = useState<{ code: QafErrorCode; message: string } | null>(null)
  const [expandedPassages, setExpandedPassages] = useState<Record<string, boolean>>({})
  const [contextMap, setContextMap] = useState<Record<string, PassageContextState>>({})
  const [arabicScale, setArabicScale] = useState<number>(25)
  const [bookmarked, setBookmarked] = useState<ReflectionTopic[]>(['Patience'])
  const [activeLevelId, setActiveLevelId] = useState<string>('lvl1')
  const [timerSeconds, setTimerSeconds] = useState<number>(READING_LEVELS[0].minutes * 60)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [noteDraft, setNoteDraft] = useState<string>('')
  const [savedNotes, setSavedNotes] = useState<SavedReflectionNote[]>(() => {
    try {
      const raw = window.localStorage.getItem(REFLECTION_NOTES_KEY)
      if (raw) return JSON.parse(raw) as SavedReflectionNote[]
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'note-seed-1',
        topic: 'Patience',
        reference: 'SURAH AL-BAQARAH · 2:153',
        text: 'Pausing for two quiet minutes before study helps me reset my intention instead of rushing.',
        savedAt: 'Today',
      },
    ]
  })

  const activeLevel =
    READING_LEVELS.find((l) => l.id === activeLevelId) ?? READING_LEVELS[0]
  const dailyVerseTarget = Math.max(5, dailyPageGoal * 10)
  const dailyVersePct = Math.min(100, Math.round((versesReadToday / dailyVerseTarget) * 100))

  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          onEarnHasanat(
            activeLevel.reward,
            3,
            `${activeLevel.label} complete · +${activeLevel.reward} hasanat`
          )
          return activeLevel.minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, activeLevel, onEarnHasanat])

  const selectLevel = (levelId: string) => {
    const next = READING_LEVELS.find((l) => l.id === levelId) ?? READING_LEVELS[0]
    setActiveLevelId(next.id)
    setTimerRunning(false)
    setTimerSeconds(next.minutes * 60)
  }

  const currentIdx = Math.max(
    0,
    reflections.findIndex((r) => r.topic === activeTopic)
  )
  const current = reflections[currentIdx] ?? reflections[0]
  const isAdded = addedTopics.includes(current.topic)
  const isBookmarked = bookmarked.includes(current.topic)
  const liveVerse = liveVerses[current.topic]
  const topicPrompt = TOPIC_QAF_QUERIES[current.topic]

  useEffect(() => {
    setVerseTafsirExpanded(false)
  }, [current.topic])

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

    const outcome = await searchQafPassages(trimmed, 4)
    setQafHasSearched(true)
    setQafLoading(false)

    if (!outcome.ok) {
      setQafResults([])
      setQafError({ code: outcome.code, message: outcome.error })
      return
    }

    setQafResults(outcome.results)
    setExpandedPassages({})
    setContextMap({})
  }

  const handleQafSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    runQafSearch(qafQuery)
  }

  const handleQuickTopicSearch = () => {
    if (!topicPrompt) return
    setQafQuery(topicPrompt.label)
    runQafSearch(topicPrompt.query)
  }

  const handleTogglePassage = (passageId: string) => {
    setExpandedPassages((prev) => ({
      ...prev,
      [passageId]: !prev[passageId],
    }))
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

  const stepTopic = (delta: number) => {
    const nextIdx = (currentIdx + delta + reflections.length) % reflections.length
    onSelectTopic(reflections[nextIdx].topic)
  }

  const toggleBookmark = () => {
    setBookmarked((prev) =>
      prev.includes(current.topic)
        ? prev.filter((t) => t !== current.topic)
        : [...prev, current.topic]
    )
  }

  const handleSaveReflectionNote = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = noteDraft.trim()
    if (!trimmed) return
    const nextNote: SavedReflectionNote = {
      id: `note-${Date.now()}`,
      topic: current.topic,
      reference: current.reference,
      text: trimmed,
      savedAt: 'Just now',
    }
    setSavedNotes((prev) => {
      const updated = [nextNote, ...prev]
      try {
        window.localStorage.setItem(REFLECTION_NOTES_KEY, JSON.stringify(updated))
      } catch {
        // ignore storage errors
      }
      return updated
    })
    setNoteDraft('')
    onEarnHasanat(150, 0, 'Reflection saved · +150 hasanat')
  }

  const verseTafsir = liveVerse?.tafsir
  const verseTafsirHasMore =
    Boolean(verseTafsir && verseTafsir.fullText.length > verseTafsir.snippet.length + 12)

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

          <div className="view-seg-tabs" role="tablist" aria-label="Qur'an view">
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'read'}
              className={`view-seg-btn ${activeView === 'read' ? 'active' : ''}`}
              onClick={() => setActiveView('read')}
            >
              Read
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'stats'}
              className={`view-seg-btn ${activeView === 'stats' ? 'active' : ''}`}
              onClick={() => setActiveView('stats')}
            >
              Progress
            </button>
          </div>
        </header>

        {activeView === 'stats' ? (
          <div className="row g-4 align-items-start mb-4">
            <div className="col-12 col-lg-5">
              <QuranStatsPanel
                goalSubtitle={current.reference}
                ctaLabel="Back to Mushaf (+420 hasanat)"
                onCtaClick={() => {
                  onEarnHasanat(420, 1, 'Verse read · +420 hasanat')
                  setActiveView('read')
                }}
                hasanatToday={hasanat}
                versesToday={versesReadToday}
                pagesToday={pagesReadToday}
              />
            </div>
            <div className="col-12 col-lg-7">
              <div className="reading-hud-pill" aria-label="Reading summary">
                <div className="reading-hud-cell">
                  <div className="reading-hud-val" style={{ color: '#FF9C90' }}>
                    {formatHasanatCount(hasanat)}
                  </div>
                  <div className="reading-hud-lbl">Hasanat</div>
                </div>
                <div className="reading-hud-cell">
                  <div className="reading-hud-val" style={{ color: 'var(--accent-lime)' }}>
                    {versesReadToday} / {dailyVerseTarget}
                  </div>
                  <div className="reading-hud-lbl">Verses today</div>
                </div>
                <div className="reading-hud-cell">
                  <div className="reading-hud-val" style={{ color: 'var(--accent-mint)' }}>
                    {formatTimer(timerSeconds)}
                  </div>
                  <div className="reading-hud-lbl">Focus timer</div>
                </div>
              </div>

              <section className="reading-level-card" aria-label="Reading levels">
                <div className="reading-level-top">
                  <div className="level-pills" role="group" aria-label="Choose reading level">
                    {READING_LEVELS.map((lvl) => (
                      <button
                        key={lvl.id}
                        type="button"
                        className={`level-pill ${activeLevelId === lvl.id ? 'active' : ''}`}
                        onClick={() => selectLevel(lvl.id)}
                      >
                        {lvl.label} ({lvl.minutes}m)
                      </button>
                    ))}
                  </div>
                  <div className="level-timer-group">
                    <span className="level-timer-readout">{formatTimer(timerSeconds)}</span>
                    <button
                      type="button"
                      className={`level-timer-btn ${timerRunning ? 'running' : ''}`}
                      onClick={() => setTimerRunning((r) => !r)}
                    >
                      {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                      <span>{timerRunning ? 'Pause' : 'Start session'}</span>
                    </button>
                  </div>
                </div>
              </section>

              <div className="juz-strip" style={{ marginBottom: 0 }}>
                <div className="juz-strip-meta">
                  <span>
                    <strong>Daily commitment:</strong> {dailyPageGoal}{' '}
                    {dailyPageGoal === 1 ? 'page' : 'pages'} ({versesReadToday}/{dailyVerseTarget} verses)
                  </span>
                  <span className="hasanat-reward-chip">+420 hasanat / ayah</span>
                </div>
                <div className="progress-track" style={{ marginBottom: 0, height: 6 }}>
                  <div className="progress-fill" style={{ width: `${dailyVersePct}%` }} />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Compact single-row reading bar so the Mushaf sits immediately above the fold */}
            <div className="compact-reading-bar" aria-label="Reading session status">
              <div className="compact-reading-metrics">
                <span className="compact-metric">
                  <strong>{versesReadToday}/{dailyVerseTarget}</strong> verses today
                </span>
                <span className="compact-metric-dot" aria-hidden="true">·</span>
                <span className="compact-metric">
                  <strong>{formatHasanatCount(hasanat)}</strong> hasanat
                </span>
              </div>
              <div className="compact-reading-actions">
                <span className="level-timer-readout">{formatTimer(timerSeconds)}</span>
                <button
                  type="button"
                  className={`level-timer-btn ${timerRunning ? 'running' : ''}`}
                  onClick={() => setTimerRunning((r) => !r)}
                >
                  {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                  <span>{timerRunning ? 'Pause' : 'Focus'}</span>
                </button>
              </div>
            </div>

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
            {/* Quranly + Tarteel inspired Warm Ivory Arabic Verse Card */}
            <article className="ivory-verse-card">
              <div className="ivory-verse-top">
                <span className="ivory-verse-ref">{current.reference}</span>
                <div className="ivory-verse-controls">
                  <button
                    type="button"
                    className="ivory-ctrl-btn"
                    onClick={() => setArabicScale((s) => Math.max(20, s - 2))}
                    aria-label="Decrease Arabic font size"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    className="ivory-ctrl-btn"
                    onClick={() => setArabicScale((s) => Math.min(34, s + 2))}
                    aria-label="Increase Arabic font size"
                  >
                    A+
                  </button>
                  <button
                    type="button"
                    className={`ivory-ctrl-btn ${isBookmarked ? 'saved' : ''}`}
                    onClick={toggleBookmark}
                    aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}
                  >
                    <Bookmark size={14} strokeWidth={2.2} fill={isBookmarked ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>

              <p
                lang="ar"
                dir="rtl"
                className="ivory-arabic"
                style={{ fontSize: `${arabicScale}px` }}
              >
                {liveVerse?.arabicUthmani || FALLBACK_ARABIC[current.topic]}
              </p>
            </article>

            {/* Calm Separated Translation */}
            <div className="calm-translation-card">
              <blockquote className="verse-quote" style={{ fontSize: 18, marginBottom: 10 }}>
                “{liveVerse?.translation || current.meaning}”
              </blockquote>
              <p className="verse-note">
                {liveVerse?.translatorName || 'Saheeh International'}
              </p>
            </div>

            {verseTafsir && (
              <section className="tafsir-card" aria-label="Verse tafsir">
                <div className="tafsir-header">
                  <span className="tafsir-kicker">Tafsir</span>
                  <span className="tafsir-source">{verseTafsir.sourceName}</span>
                </div>
                {verseTafsir.heading && (
                  <h2 className="tafsir-heading">{verseTafsir.heading}</h2>
                )}
                <div className="tafsir-body">
                  {(verseTafsirExpanded ? verseTafsir.fullText : verseTafsir.snippet)
                    .split('\n\n')
                    .map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                </div>
                {verseTafsirHasMore && (
                  <button
                    type="button"
                    className="tafsir-toggle-btn"
                    onClick={() => setVerseTafsirExpanded((prev) => !prev)}
                    aria-expanded={verseTafsirExpanded}
                  >
                    {verseTafsirExpanded ? (
                      <>
                        Show less
                        <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Show more
                        <ChevronDown size={14} />
                      </>
                    )}
                  </button>
                )}
              </section>
            )}
          </div>

          <div className="col-12 col-lg-6">
            <section className="reflection-block">
              <h2 className="reflection-heading">Reflection</h2>
              <p className="reflection-copy">{current.reflection}</p>
            </section>

            <section className="suggested-goal-card">
              <span className="suggested-label">Suggested daily goal</span>
              <p className="suggested-text">{current.suggestedGoal}</p>

              {/* Thumb-Friendly Bottom Stepper Bar */}
              <div className="thumb-stepper-bar">
                <button
                  type="button"
                  className="thumb-step-btn"
                  onClick={() => stepTopic(-1)}
                  aria-label="Previous topic"
                >
                  <ArrowLeft size={18} strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  className="btn-lime-full"
                  style={{ height: 46, flex: 1 }}
                  onClick={() => {
                    onEarnHasanat(420, 1, 'Ayah reflected · +420 hasanat')
                    if (!isAdded) {
                      onAddGoalToDay(current)
                    }
                  }}
                >
                  {isAdded ? (
                    <>
                      <Check size={17} strokeWidth={2.8} />
                      Log +420 hasanat
                    </>
                  ) : (
                    'Reflect & add to day (+420)'
                  )}
                </button>
                <button
                  type="button"
                  className="thumb-step-btn"
                  onClick={() => stepTopic(1)}
                  aria-label="Next topic"
                >
                  <ArrowRight size={18} strokeWidth={2.2} />
                </button>
              </div>
            </section>

            {/* Personal Reflection Journal (Tadabbur Notes) */}
            <section className="journal-card" aria-label="My personal reflection">
              <div className="section-row" style={{ marginBottom: 2 }}>
                <h2 className="section-title" style={{ fontSize: 16 }}>
                  My reflection
                </h2>
                <span className="hasanat-reward-chip">+150 hasanat</span>
              </div>
              <p className="screen-eyebrow" style={{ marginBottom: 0 }}>
                Write one takeaway from {current.reference}
              </p>

              <form onSubmit={handleSaveReflectionNote}>
                <textarea
                  className="journal-textarea"
                  placeholder="What stood out to you in this ayah today?"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  aria-label="Write your reflection"
                />
                <div className="journal-footer">
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {savedNotes.length} {savedNotes.length === 1 ? 'reflection' : 'reflections'} saved
                  </span>
                  <button
                    type="submit"
                    className="btn-mini-lime"
                    disabled={!noteDraft.trim()}
                    style={{ padding: '7px 14px', fontSize: 12.5 }}
                  >
                    Save reflection
                  </button>
                </div>
              </form>

              {savedNotes.length > 0 && (
                <div className="journal-list">
                  {savedNotes.slice(0, 3).map((note) => (
                    <div key={note.id} className="journal-entry">
                      <div className="journal-entry-meta">
                        <span>{note.reference}</span>
                        <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                          {note.savedAt}
                        </span>
                      </div>
                      <p className="journal-entry-text">{note.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Classical Tafsir Search — Translated English Snippets */}
        <section className="qaf-section" aria-labelledby="tafsir-library-heading">
          <div className="qaf-section-header">
            <div className="qaf-heading-group">
              <span className="qaf-icon-badge" aria-hidden="true">
                <QuranIcon size={17} strokeWidth={1.9} />
              </span>
              <div>
                <h2 id="tafsir-library-heading" className="qaf-title">
                  Explore more tafsir
                </h2>
                <p className="qaf-subtitle">
                  Concise classical commentary translated into English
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
                placeholder="Search a verse, theme, or tafsir topic…"
                value={qafQuery}
                onChange={(e) => setQafQuery(e.target.value)}
                disabled={qafLoading}
                aria-label="Search tafsir commentary"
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
                <GuideCompassIcon size={14} strokeWidth={1.9} />
                <span>{topicPrompt.label}</span>
              </button>
            </div>
          )}

          {qafLoading && (
            <div className="qaf-status-card" role="status" aria-live="polite">
              <Loader2 size={18} className="qaf-spin qaf-status-icon" />
              <div>
                <p className="qaf-status-title">Finding tafsir commentary…</p>
                <p className="qaf-status-copy">
                  Preparing concise English translations for your topic.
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
                    ? 'Tafsir search unavailable here'
                    : qafError.code === 'rate_limited'
                      ? 'Please pause a moment'
                      : 'Could not load commentary'}
                </p>
                <p className="qaf-status-copy">{qafError.message}</p>
                {qafError.code !== 'unconfigured' && lastSearchedQuery && (
                  <div className="qaf-status-actions">
                    <button
                      type="button"
                      className="qaf-retry-btn"
                      onClick={() => runQafSearch(lastSearchedQuery)}
                    >
                      Try again
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!qafLoading && !qafError && qafHasSearched && qafResults.length === 0 && (
            <div className="qaf-status-card" role="status" aria-live="polite">
              <QuranIcon size={18} strokeWidth={1.9} className="qaf-status-icon" />
              <div>
                <p className="qaf-status-title">No matching commentary found</p>
                <p className="qaf-status-copy">
                  Try another phrase or tap the topic suggestion above.
                </p>
              </div>
            </div>
          )}

          {!qafLoading && qafResults.length > 0 && (
            <div className="qaf-results-list" aria-live="polite">
              {qafResults.map((passage) => {
                const bookTitle =
                  passage.book?.title ||
                  passage.book?.titleArabic ||
                  passage.title ||
                  'Classical Tafsir'
                const authorName = passage.author?.name || passage.author?.nameArabic || null
                const pageRef = formatPages(passage.pages)
                const isExpanded = Boolean(expandedPassages[passage.id])
                const ctx = contextMap[passage.id]

                const fullBody = passage.englishText || passage.text
                const isEnglish = Boolean(passage.englishText)
                const snippetBody = passage.englishSnippet || trimSnippet(fullBody, 220)
                const hasMoreText = fullBody.length > snippetBody.length + 12

                return (
                  <article key={passage.id} className="qaf-result-card">
                    <header className="qaf-result-meta">
                      <div className="qaf-result-headings">
                        <h3 className="qaf-book-title" dir="auto">
                          {bookTitle}
                        </h3>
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
                        <span className="qaf-context-label">Preceding note</span>
                        {ctx.before.map((item) => (
                          <p
                            key={item.id}
                            className={item.englishText ? 'qaf-english-text qaf-english-context' : 'qaf-arabic-text qaf-arabic-context'}
                            dir={item.englishText ? 'ltr' : 'rtl'}
                          >
                            {item.englishText || item.text}
                          </p>
                        ))}
                      </div>
                    )}

                    <p
                      className={isEnglish ? 'qaf-english-text' : 'qaf-arabic-text'}
                      dir={isEnglish ? 'ltr' : 'rtl'}
                    >
                      {isExpanded ? fullBody : snippetBody}
                    </p>

                    {ctx?.expanded && ctx.after.length > 0 && (
                      <div className="qaf-context-block">
                        <span className="qaf-context-label">Continuing note</span>
                        {ctx.after.map((item) => (
                          <p
                            key={item.id}
                            className={item.englishText ? 'qaf-english-text qaf-english-context' : 'qaf-arabic-text qaf-arabic-context'}
                            dir={item.englishText ? 'ltr' : 'rtl'}
                          >
                            {item.englishText || item.text}
                          </p>
                        ))}
                      </div>
                    )}

                    {ctx?.expanded && ctx.error && (
                      <p className="qaf-context-error" role="status">
                        {ctx.error}
                      </p>
                    )}

                    <footer className="qaf-result-footer">
                      <div className="qaf-links-group">
                        {hasMoreText && (
                          <button
                            type="button"
                            className="qaf-context-btn"
                            onClick={() => handleTogglePassage(passage.id)}
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? (
                              <>
                                Show less
                                <ChevronUp size={14} />
                              </>
                            ) : (
                              <>
                                Show more
                                <ChevronDown size={14} />
                              </>
                            )}
                          </button>
                        )}

                        {isExpanded && (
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
                                Loading…
                              </>
                            ) : ctx?.expanded ? (
                              'Hide context'
                            ) : (
                              'More context'
                            )}
                          </button>
                        )}
                      </div>

                      {passage.url && (
                        <a
                          href={passage.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="qaf-ext-link"
                        >
                          Source
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </footer>
                  </article>
                )
              })}
            </div>
          )}
        </section>
          </>
        )}
      </div>
    </div>
  )
}
