import React, { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Heart,
  Loader2,
  Pause,
  Play,
  Search,
  Settings,
  Volume2,
  X,
} from 'lucide-react'
import {
  FocusClockIcon,
  HasanatHeartIcon,
  LevelUpTractionIcon,
  VersesStackIcon,
} from '../components/DeenflowIcons'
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
  stats?: unknown
  dailyVerseGoal?: number
  lastReadReference?: string
  lastReadVerseKey?: string
  completedVerseKeys?: string[]
  khatmVerseCount?: number
  onCompleteVerse?: (verseKey: string, reference: string, reward: number) => void
  onRecordReadingTime?: (seconds: number) => void
  onEarnHasanat: (amount: number, versesDelta?: number, label?: string) => void
}

const RECITER_STORAGE_KEY = 'deenflow.quranReciter.v1'
const TRANSLATION_LANG_STORAGE_KEY = 'deenflow.translationLang.v1'

interface QuranReciter {
  id: string
  name: string
  shortName: string
  folder: string
}

const QURAN_RECITERS: QuranReciter[] = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', shortName: 'Alafasy', folder: 'Alafasy_128kbps' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', shortName: 'Al-Husary', folder: 'Husary_128kbps' },
  { id: 'abdulbasit', name: 'Abdul Basit (Murattal)', shortName: 'Abdul Basit', folder: 'Abdul_Basit_Murattal_192kbps' },
  { id: 'sudais', name: 'Abdul Rahman Al-Sudais', shortName: 'Al-Sudais', folder: 'Abdurrahmaan_As-Sudais_192kbps' },
  { id: 'muaiqly', name: 'Maher Al-Muaiqly', shortName: 'Al-Muaiqly', folder: 'MaherAlMuaiqly128kbps' },
  { id: 'ghamdi', name: 'Saad Al-Ghamdi', shortName: 'Al-Ghamdi', folder: 'Ghamadi_40kbps' },
]

interface TranslationLanguageOption {
  code: string
  label: string
  translator: string
  translationId: string
  speechLang: string
  rtl?: boolean
}

const TRANSLATION_LANGUAGES: TranslationLanguageOption[] = [
  { code: 'en', label: 'English', translator: 'Saheeh International', translationId: '20', speechLang: 'en-US' },
  { code: 'fr', label: 'Français', translator: 'Muhammad Hamidullah', translationId: '31', speechLang: 'fr-FR' },
  { code: 'ur', label: 'اردو (Urdu)', translator: 'Tafheem ul Quran', translationId: '97', speechLang: 'ur-PK', rtl: true },
  { code: 'id', label: 'Indonesia', translator: 'Kemenag RI', translationId: '33', speechLang: 'id-ID' },
  { code: 'tr', label: 'Türkçe', translator: 'Diyanet İşleri', translationId: '77', speechLang: 'tr-TR' },
  { code: 'es', label: 'Español', translator: 'Isa García', translationId: '83', speechLang: 'es-ES' },
  { code: 'ms', label: 'Melayu', translator: 'Abdullah Basmeih', translationId: '39', speechLang: 'ms-MY' },
  { code: 'bn', label: 'বাংলা (Bengali)', translator: 'Taisirul Quran', translationId: '161', speechLang: 'bn-BD' },
]

const TOPIC_AUDIO_KEYS: Record<ReflectionTopic, string[]> = {
  Discipline: ['94:7', '94:8'],
  Patience: ['2:153'],
  Gratitude: ['14:7'],
  Time: ['103:1', '103:2', '103:3'],
}

const TOPIC_SURAH_META: Record<
  ReflectionTopic,
  { number: number; name: string; verseLabel: string; juz: number; likes: string; reward: number }
> = {
  Discipline: { number: 94, name: 'Ash-Sharh', verseLabel: '7/8', juz: 30, likes: '1.2K', reward: 420 },
  Patience: { number: 2, name: 'Al-Baqarah', verseLabel: '153/286', juz: 2, likes: '1.5K', reward: 420 },
  Gratitude: { number: 14, name: 'Ibrahim', verseLabel: '7/52', juz: 13, likes: '1.8K', reward: 420 },
  Time: { number: 103, name: 'Al-Asr', verseLabel: '1-3/3', juz: 30, likes: '2.1K', reward: 420 },
}

const FALLBACK_ARABIC: Record<ReflectionTopic, string> = {
  Discipline: 'فَإِذَا فَرَغْتَ فَانصَبْ ۝ وَإِلَىٰ رَبِّكَ فَارْغَب',
  Patience: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
  Gratitude: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
  Time: 'وَالْعَصْرِ ۝ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ۝ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ',
}

const READING_LEVELS = [
  { id: 'lvl1', badge: 'Lvl 01', title: 'Focus reading', minutes: 2, reward: 300 },
  { id: 'lvl4', badge: 'Lvl 04', title: 'Steady reflection', minutes: 5, reward: 650 },
  { id: 'lvl10', badge: 'Lvl 10', title: 'Deep immersion', minutes: 10, reward: 1200 },
]

function buildEveryAyahUrl(folder: string, verseKey: string): string {
  const [ch, vs] = verseKey.split(':')
  const surah = String(Number(ch) || 1).padStart(3, '0')
  const ayah = String(Number(vs) || 1).padStart(3, '0')
  return `https://everyayah.com/data/${folder}/${surah}${ayah}.mp3`
}

function formatTimer(totalSec: number): string {
  const safe = Math.max(0, totalSec)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function splitTimerDigits(totalSec: number): [string, string, string, string] {
  const safe = Math.max(0, totalSec)
  const mins = String(Math.floor(safe / 60)).padStart(2, '0')
  const secs = String(safe % 60).padStart(2, '0')
  return [mins[0], mins[1], secs[0], secs[1]]
}

function formatHasanatCount(val: number): string {
  return val >= 1000 ? `${(val / 1000).toFixed(1)}K` : String(val)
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
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [liveVerses, setLiveVerses] = useState<Record<string, LiveQuranVerse>>({})
  const [translationLoading, setTranslationLoading] = useState(false)
  const [verseTafsirExpanded, setVerseTafsirExpanded] = useState(false)

  // Translation language state (persisted)
  const [translationLangCode, setTranslationLangCode] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(TRANSLATION_LANG_STORAGE_KEY)
      if (saved && TRANSLATION_LANGUAGES.some((l) => l.code === saved)) return saved
    } catch {
      // ignore storage errors
    }
    return 'en'
  })
  const activeLanguage =
    TRANSLATION_LANGUAGES.find((l) => l.code === translationLangCode) ?? TRANSLATION_LANGUAGES[0]

  // Translation Speech Audio state
  const [translationSpeaking, setTranslationSpeaking] = useState(false)
  const [translationAudioNote, setTranslationAudioNote] = useState<string | null>(null)

  // Arabic Recitation Audio state
  const [reciterId, setReciterId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(RECITER_STORAGE_KEY) || QURAN_RECITERS[0].id
    } catch {
      return QURAN_RECITERS[0].id
    }
  })
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // Qur'an Hub vs Reader entry flow + Reading Mode (Mushaf / Verse / Page)
  const [viewMode, setViewMode] = useState<'hub' | 'reader'>('hub')
  const [readingMode, setReadingMode] = useState<'mushaf' | 'verse' | 'page'>('verse')

  // Mushaf & Focus Timer state
  const [arabicScale, setArabicScale] = useState<number>(27)
  const [bookmarked, setBookmarked] = useState<ReflectionTopic[]>(['Patience'])
  const [hearted, setHearted] = useState<ReflectionTopic[]>([])
  const [activeLevelId, setActiveLevelId] = useState<string>('lvl1')
  const [timerSeconds, setTimerSeconds] = useState<number>(READING_LEVELS[0].minutes * 60)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [sessionElapsedSec, setSessionElapsedSec] = useState<number>(8)
  const [totalFocusMinutes, setTotalFocusMinutes] = useState<number>(0)

  // Qaf Search state
  const [qafQuery, setQafQuery] = useState('')
  const [lastSearchedQuery, setLastSearchedQuery] = useState('')
  const [qafResults, setQafResults] = useState<QafPassage[]>([])
  const [qafLoading, setQafLoading] = useState(false)
  const [qafHasSearched, setQafHasSearched] = useState(false)
  const [qafError, setQafError] = useState<{ code: QafErrorCode; message: string } | null>(null)
  const [expandedPassages, setExpandedPassages] = useState<Record<string, boolean>>({})
  const [contextMap, setContextMap] = useState<Record<string, PassageContextState>>({})

  const activeLevel =
    READING_LEVELS.find((l) => l.id === activeLevelId) ?? READING_LEVELS[0]
  const dailyVerseTarget = Math.max(5, dailyPageGoal * 10)
  const versesLeft = Math.max(0, dailyVerseTarget - versesReadToday)
  const dailyVersePct = Math.min(100, Math.round((versesReadToday / dailyVerseTarget) * 100))

  const currentIdx = Math.max(
    0,
    reflections.findIndex((r) => r.topic === activeTopic)
  )
  const current = reflections[currentIdx] ?? reflections[0]
  const surahMeta = TOPIC_SURAH_META[current.topic]
  const isAdded = addedTopics.includes(current.topic)
  const isBookmarked = bookmarked.includes(current.topic)
  const isHearted = hearted.includes(current.topic)
  const cacheKey = `${current.topic}:${activeLanguage.translationId}`
  const liveVerse = liveVerses[cacheKey]
  const topicPrompt = TOPIC_QAF_QUERIES[current.topic]

  const displayedArabic = liveVerse?.arabicUthmani || FALLBACK_ARABIC[current.topic]
  const displayedTranslation = liveVerse?.translation || current.meaning
  const displayedTranslator = liveVerse?.translatorName || activeLanguage.translator

  const stopTranslationAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setTranslationSpeaking(false)
  }

  const stopArabicAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
      audioRef.current = null
    }
    setAudioPlaying(false)
    setAudioLoading(false)
  }

  // Live countdown + session elapsed clock
  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      setSessionElapsedSec((s) => s + 1)
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          setTotalFocusMinutes((m) => m + activeLevel.minutes)
          onEarnHasanat(
            activeLevel.reward,
            3,
            `${activeLevel.badge} complete · +${activeLevel.reward} hasanat`
          )
          return activeLevel.minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, activeLevel, onEarnHasanat])

  // Stop audio when topic or language changes
  useEffect(() => {
    setVerseTafsirExpanded(false)
    stopArabicAudio()
    stopTranslationAudio()
    setAudioError(null)
    setTranslationAudioNote(null)
  }, [current.topic, activeLanguage.code])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopArabicAudio()
      stopTranslationAudio()
    }
  }, [])

  // Fetch live Quran verse + translation in chosen language
  useEffect(() => {
    if (liveVerses[cacheKey]) return
    const verseKey = TOPIC_VERSE_KEYS[current.topic]
    if (!verseKey) return
    let cancelled = false
    setTranslationLoading(true)

    fetchLiveQuranVerse(verseKey, activeLanguage.translationId).then((verse) => {
      if (!cancelled) {
        if (verse) {
          setLiveVerses((prev) => ({ ...prev, [cacheKey]: verse }))
        }
        setTranslationLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [cacheKey, current.topic, activeLanguage.translationId, liveVerses])

  const handleLanguageChange = (nextCode: string) => {
    setTranslationLangCode(nextCode)
    try {
      window.localStorage.setItem(TRANSLATION_LANG_STORAGE_KEY, nextCode)
    } catch {
      // ignore storage errors
    }
  }

  const handleSelectReciter = (nextId: string) => {
    stopArabicAudio()
    setReciterId(nextId)
    try {
      window.localStorage.setItem(RECITER_STORAGE_KEY, nextId)
    } catch {
      // ignore storage errors
    }
  }

  const selectLevel = (levelId: string) => {
    const next = READING_LEVELS.find((l) => l.id === levelId) ?? READING_LEVELS[0]
    setActiveLevelId(next.id)
    setTimerRunning(false)
    setTimerSeconds(next.minutes * 60)
  }

  // Arabic Recitation Audio (EveryAyah real MP3 streaming)
  const toggleArabicAudio = () => {
    setAudioError(null)
    if (audioPlaying || audioLoading) {
      stopArabicAudio()
      return
    }
    stopTranslationAudio()

    const activeReciter =
      QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0]
    const keys = TOPIC_AUDIO_KEYS[current.topic] ?? ['2:153']
    const urls = keys.map((k) => buildEveryAyahUrl(activeReciter.folder, k))

    setAudioLoading(true)

    const playIndex = (idx: number) => {
      if (idx >= urls.length) {
        stopArabicAudio()
        return
      }
      const audio = new Audio(urls[idx])
      audioRef.current = audio
      audio.oncanplay = () => {
        setAudioLoading(false)
        setAudioPlaying(true)
      }
      audio.onended = () => playIndex(idx + 1)
      audio.onerror = () => {
        stopArabicAudio()
        setAudioError(`Could not stream ${activeReciter.shortName} right now.`)
      }
      audio.play().catch(() => {
        stopArabicAudio()
        setAudioError('Tap again to allow audio playback.')
      })
    }

    playIndex(0)
  }

  // Translation Audio (Web Speech API auto-adjusted to activeLanguage.speechLang)
  const toggleTranslationAudio = () => {
    setTranslationAudioNote(null)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTranslationAudioNote('Voice playback is not supported in this browser.')
      return
    }

    if (translationSpeaking) {
      stopTranslationAudio()
      return
    }

    stopArabicAudio()
    window.speechSynthesis.cancel()

    const cleanText = displayedTranslation.replace(/\s+/g, ' ').trim()
    if (!cleanText) return

    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.lang = activeLanguage.speechLang
    utterance.rate = 0.94

    // Pick the best matching voice for the selected translation language
    const voices = window.speechSynthesis.getVoices()
    const targetLower = activeLanguage.speechLang.toLowerCase()
    const langPrefix = targetLower.split('-')[0]
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === targetLower) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${langPrefix}-`) || v.lang.toLowerCase() === langPrefix)
    if (matchedVoice) {
      utterance.voice = matchedVoice
    }

    utterance.onstart = () => setTranslationSpeaking(true)
    utterance.onend = () => setTranslationSpeaking(false)
    utterance.onerror = () => {
      setTranslationSpeaking(false)
      setTranslationAudioNote(`Tap again to listen in ${activeLanguage.label}.`)
    }

    setTranslationSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const stepReflection = (delta: number) => {
    const nextIdx = (currentIdx + delta + reflections.length) % reflections.length
    onSelectTopic(reflections[nextIdx].topic)
  }

  const handleMarkDone = () => {
    onEarnHasanat(surahMeta.reward, 1, `Completed ${surahMeta.name} · +${surahMeta.reward} hasanat`)
    stepReflection(1)
    setViewMode('hub')
  }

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

  const handleToggleContext = async (passage: QafPassage) => {
    const existing = contextMap[passage.id]
    if (existing && !existing.loading) {
      setContextMap((prev) => ({
        ...prev,
        [passage.id]: { ...existing, expanded: !existing.expanded },
      }))
      return
    }
    if (!passage.id) return

    setContextMap((prev) => ({
      ...prev,
      [passage.id]: { loading: true, expanded: true, before: [], after: [] },
    }))

    const outcome = await fetchQafPassageContext(passage.id, 1)
    if (!outcome.ok) {
      setContextMap((prev) => ({
        ...prev,
        [passage.id]: {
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
      [passage.id]: {
        loading: false,
        expanded: true,
        before: outcome.before,
        after: outcome.after,
      },
    }))
  }

  const [d0, d1, d2, d3] = splitTimerDigits(timerSeconds)
  const verseTafsir = liveVerse?.tafsir
  const verseTafsirHasMore =
    Boolean(verseTafsir && verseTafsir.fullText.length > verseTafsir.snippet.length + 12)

  if (viewMode === 'hub') {
    return (
      <div className="screen-scroll">
        <div className="container-xl px-0">
          <header className="screen-header" style={{ marginBottom: 18 }}>
            <div>
              <p className="screen-eyebrow">Qur&apos;an Hub</p>
              <h1 className="screen-title">Your Qur&apos;an journey</h1>
            </div>
            <span className="streak-pill">25 day streak</span>
          </header>

          <div className="row g-4 align-items-start">
            <div className="col-12 col-lg-5">
              <QuranStatsPanel
                goalSubtitle={`${surahMeta.number} ${surahMeta.name} | ${surahMeta.verseLabel}`}
                ctaLabel="Start Reading"
                onCtaClick={() => setViewMode('reader')}
                hasanatToday={hasanat}
                versesToday={versesReadToday}
                pagesToday={pagesReadToday}
              />
            </div>

            <div className="col-12 col-lg-7">
              <section className="quran-hub-card" aria-label="Choose reading mode">
                <div className="section-row" style={{ marginBottom: 0 }}>
                  <h2 className="section-title" style={{ fontSize: 16 }}>
                    Choose how to read
                  </h2>
                  <span className="section-meta-lime">
                    {versesReadToday}/{dailyVerseTarget} verses today
                  </span>
                </div>

                <div className="quran-mode-grid" role="radiogroup" aria-label="Reading mode">
                  {(
                    [
                      { id: 'mushaf', label: 'Mushaf', sub: 'Full page view' },
                      { id: 'verse', label: 'Verse', sub: 'Ayah by ayah' },
                      { id: 'page', label: 'Page', sub: 'Daily page goal' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`quran-mode-tile ${readingMode === opt.id ? 'active' : ''}`}
                      onClick={() => setReadingMode(opt.id)}
                      aria-pressed={readingMode === opt.id}
                    >
                      <strong>{opt.label}</strong>
                      <span>{opt.sub}</span>
                    </button>
                  ))}
                </div>

                <div>
                  <div className="section-row" style={{ marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Select reflection focus
                    </span>
                  </div>
                  <div className="topic-pills" style={{ marginBottom: 0 }}>
                    {reflections.map((item) => {
                      const isActive = item.topic === activeTopic
                      return (
                        <button
                          key={item.topic}
                          type="button"
                          className={`topic-pill ${isActive ? 'active' : ''}`}
                          onClick={() => onSelectTopic(item.topic)}
                        >
                          {item.topic}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-lime-full"
                  onClick={() => setViewMode('reader')}
                >
                  Open {readingMode === 'mushaf' ? 'Mushaf' : readingMode === 'page' ? 'Page' : 'Verse'} Reader
                </button>
              </section>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="quran-immersive-screen">
      <div className="quran-immersive-inner">
        {/* 1. Top Floating HUD Bar (matches reference) */}
        <header className="quran-top-hud">
          <button
            type="button"
            className="quran-hud-icon-btn"
            onClick={() => setViewMode('hub')}
            aria-label="Back to Qur'an Hub"
            title="Back to Qur'an Hub"
          >
            <ArrowLeft size={20} strokeWidth={2.2} />
          </button>

          <div className="quran-hud-pill" aria-label="Reading stats">
            <span className="quran-hud-metric">
              <HasanatHeartIcon size={16} />
              <strong>{formatHasanatCount(hasanat)}</strong>
            </span>
            <span className="quran-hud-sep" aria-hidden="true" />
            <span className="quran-hud-metric">
              <VersesStackIcon size={15} />
              <strong>{versesReadToday}</strong>
            </span>
            <span className="quran-hud-sep" aria-hidden="true" />
            <span className="quran-hud-metric">
              <FocusClockIcon size={15} />
              <strong>{formatTimer(sessionElapsedSec)}</strong>
            </span>
          </div>

          <button
            type="button"
            className="quran-hud-icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="Qur'an settings and progress"
            title="Settings & Progress"
          >
            <Settings size={20} strokeWidth={2} />
          </button>
        </header>

        {/* 2. Focus Timer / Level Glass Card (exact split-digit style) */}
        <section
          className="quran-level-glass"
          aria-label="Reading focus timer"
          onClick={() => setTimerRunning((r) => !r)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setTimerRunning((r) => !r)
            }
          }}
        >
          <div className="quran-level-emblem">
            <span className="quran-level-badge">{activeLevel.badge}</span>
            <div className={`quran-emblem-orb ${timerRunning ? 'active' : ''}`}>
              <LevelUpTractionIcon
                size={24}
                level={activeLevelId === 'lvl10' ? 3 : activeLevelId === 'lvl4' ? 2 : 1}
              />
            </div>
          </div>

          <div className="quran-level-center">
            <div className="quran-level-header-row">
              <span className="quran-level-title">{activeLevel.title}</span>
              <span className="quran-total-pill">
                Total: {totalFocusMinutes} min
              </span>
            </div>

            <div className="quran-flip-timer" aria-live="off">
              <span className="quran-digit-tile">{d0}</span>
              <span className="quran-digit-tile">{d1}</span>
              <span className="quran-digit-colon">:</span>
              <span className="quran-digit-tile">{d2}</span>
              <span className="quran-digit-tile">{d3}</span>
              <span className="quran-timer-state-dot" title={timerRunning ? 'Tap to pause' : 'Tap to start'}>
                {timerRunning ? <Pause size={13} /> : <Play size={13} />}
              </span>
            </div>
          </div>
        </section>

        {/* 3. Smooth Mint-Lime Goal Progress Bar */}
        <div
          className="quran-goal-pill"
          role="progressbar"
          aria-valuenow={dailyVersePct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Daily Qur'an goal"
        >
          <div className="quran-goal-pill-left">
            <span className="quran-goal-pill-title">Goal</span>
            <span className="quran-goal-pill-sub">
              {versesReadToday}/{dailyVerseTarget} verses
            </span>
          </div>
          <span className={`quran-goal-check ${dailyVersePct >= 100 ? 'complete' : ''}`}>
            <Check size={15} strokeWidth={3} />
          </span>
        </div>

        {/* 4. Centered Juz & Verses Left Line */}
        <p className="quran-juz-caption">
          Juz {surahMeta.juz} : {versesLeft} Verses left
        </p>

        {/* 5. Pure White Floating Mushaf Card */}
        <article className="quran-mushaf-white-card">
          <div className="quran-mushaf-topbar">
            <div className="quran-mushaf-icon-group">
              <button
                type="button"
                className="quran-mushaf-icon-btn"
                onClick={() => {
                  setSearchOpen(true)
                  if (!qafHasSearched && topicPrompt) {
                    setQafQuery(topicPrompt.query)
                  }
                }}
                aria-label="Search classical library"
                title="Search library & topics"
              >
                <Search size={19} strokeWidth={2} />
              </button>
              <button
                type="button"
                className={`quran-mushaf-icon-btn ${audioPlaying ? 'active' : ''}`}
                onClick={toggleArabicAudio}
                aria-label={audioPlaying ? 'Pause Arabic recitation' : 'Listen to Arabic recitation'}
                title={audioPlaying ? 'Pause Arabic recitation' : 'Listen to Arabic recitation'}
              >
                {audioLoading ? (
                  <Loader2 size={19} className="spin-icon" />
                ) : audioPlaying ? (
                  <Pause size={19} strokeWidth={2.2} />
                ) : (
                  <Volume2 size={19} strokeWidth={2} />
                )}
              </button>
            </div>

            <div className="quran-mushaf-surah">
              <strong>
                {surahMeta.number}. {surahMeta.name}
              </strong>
              <span>{surahMeta.verseLabel}</span>
            </div>

            <div className="quran-mushaf-icon-group">
              <button
                type="button"
                className={`quran-mushaf-icon-btn has-count ${isHearted ? 'hearted' : ''}`}
                onClick={() =>
                  setHearted((prev) =>
                    prev.includes(current.topic)
                      ? prev.filter((t) => t !== current.topic)
                      : [...prev, current.topic]
                  )
                }
                aria-label="Like verse"
              >
                <Heart size={18} strokeWidth={2} fill={isHearted ? 'currentColor' : 'none'} />
                <span>{surahMeta.likes}</span>
              </button>
              <button
                type="button"
                className={`quran-mushaf-icon-btn ${isBookmarked ? 'bookmarked' : ''}`}
                onClick={() =>
                  setBookmarked((prev) =>
                    prev.includes(current.topic)
                      ? prev.filter((t) => t !== current.topic)
                      : [...prev, current.topic]
                  )
                }
                aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark verse'}
              >
                <Bookmark size={18} strokeWidth={2} fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          {audioError && <p className="quran-mushaf-audio-err">{audioError}</p>}

          <p
            className="quran-mushaf-arabic"
            dir="rtl"
            lang="ar"
            style={{ fontSize: `${arabicScale}px` }}
          >
            {displayedArabic}
          </p>
        </article>

        {/* 6. Smooth On-Background Translation + Audio & Language Selector */}
        <section className="quran-translation-flow" aria-label="Verse translation">
          <div className="quran-translation-controls">
            <button
              type="button"
              className={`quran-trans-audio-btn ${translationSpeaking ? 'speaking' : ''}`}
              onClick={toggleTranslationAudio}
              aria-label={
                translationSpeaking
                  ? `Stop ${activeLanguage.label} translation audio`
                  : `Listen to translation in ${activeLanguage.label}`
              }
            >
              {translationSpeaking ? (
                <Pause size={15} strokeWidth={2.3} />
              ) : (
                <Volume2 size={15} strokeWidth={2.2} />
              )}
              <span>{translationSpeaking ? 'Listening…' : 'Listen'}</span>
            </button>

            <label className="quran-lang-pill" aria-label="Translation language">
              <Globe size={14} strokeWidth={2.1} />
              <select
                className="quran-lang-select"
                value={activeLanguage.code}
                onChange={(e) => handleLanguageChange(e.target.value)}
                aria-label="Choose translation language"
              >
                {TRANSLATION_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {translationLoading ? (
            <div className="quran-translation-loading">
              <Loader2 size={16} className="spin-icon" />
              <span>Loading {activeLanguage.label} translation…</span>
            </div>
          ) : (
            <p
              className="quran-translation-text"
              dir={activeLanguage.rtl ? 'rtl' : 'ltr'}
              lang={activeLanguage.code}
            >
              {displayedTranslation}
            </p>
          )}

          <div className="quran-translation-meta-row">
            <span className="quran-translator-attr">{displayedTranslator}</span>
            {translationAudioNote && (
              <span className="quran-audio-note">{translationAudioNote}</span>
            )}
          </div>

          {/* Subtle expandable Tafsir snippet */}
          {verseTafsir && (
            <div className="quran-inline-tafsir">
              <button
                type="button"
                className="quran-inline-tafsir-toggle"
                onClick={() => setVerseTafsirExpanded((prev) => !prev)}
                aria-expanded={verseTafsirExpanded}
              >
                <span>Tafsir · {verseTafsir.sourceName}</span>
                {verseTafsirExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {verseTafsirExpanded && (
                <div className="quran-inline-tafsir-body">
                  {verseTafsir.heading && (
                    <strong className="quran-inline-tafsir-heading">{verseTafsir.heading}</strong>
                  )}
                  <p>{verseTafsirHasMore ? verseTafsir.fullText : verseTafsir.snippet}</p>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 7. Bottom 3-Button Thumb Bar (matches reference layout) */}
        <footer className="quran-bottom-thumb-bar">
          <button
            type="button"
            className="quran-thumb-prev"
            onClick={() => stepReflection(-1)}
            aria-label="Previous verse"
          >
            <ArrowLeft size={21} strokeWidth={2.3} />
          </button>

          <button
            type="button"
            className="quran-thumb-done"
            onClick={handleMarkDone}
          >
            I&apos;m Done
          </button>

          <div className="quran-thumb-next-wrap">
            <span className="quran-reward-float">+{surahMeta.reward}</span>
            <button
              type="button"
              className="quran-thumb-next"
              onClick={() => stepReflection(1)}
              aria-label="Next verse"
            >
              <ArrowRight size={21} strokeWidth={2.3} />
            </button>
          </div>
        </footer>
      </div>

      {/* Settings & Progress Drawer */}
      {settingsOpen && (
        <div className="quran-sheet-overlay" role="dialog" aria-modal="true" aria-label="Qur'an settings and progress">
          <div className="quran-sheet-backdrop" onClick={() => setSettingsOpen(false)} />
          <div className="quran-sheet-card">
            <div className="quran-sheet-header">
              <h2>Reading settings &amp; progress</h2>
              <button
                type="button"
                className="quran-sheet-close"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
              >
                <X size={18} />
              </button>
            </div>

            <div className="quran-sheet-section">
              <span className="quran-sheet-label">Reflection topic</span>
              <div className="quran-sheet-chips">
                {reflections.map((item) => (
                  <button
                    key={item.topic}
                    type="button"
                    className={`quran-sheet-chip ${item.topic === activeTopic ? 'active' : ''}`}
                    onClick={() => onSelectTopic(item.topic)}
                  >
                    {item.topic}
                  </button>
                ))}
              </div>
            </div>

            <div className="quran-sheet-section">
              <span className="quran-sheet-label">Arabic text size</span>
              <div className="quran-sheet-chips">
                <button
                  type="button"
                  className="quran-sheet-chip"
                  onClick={() => setArabicScale((s) => Math.max(20, s - 2))}
                >
                  A- Smaller
                </button>
                <span className="quran-size-readout">{arabicScale}px</span>
                <button
                  type="button"
                  className="quran-sheet-chip"
                  onClick={() => setArabicScale((s) => Math.min(36, s + 2))}
                >
                  A+ Larger
                </button>
              </div>
            </div>

            <div className="quran-sheet-section">
              <span className="quran-sheet-label">Arabic reciter</span>
              <div className="quran-sheet-chips">
                {QURAN_RECITERS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`quran-sheet-chip ${r.id === reciterId ? 'active' : ''}`}
                    onClick={() => handleSelectReciter(r.id)}
                  >
                    {r.shortName}
                  </button>
                ))}
              </div>
            </div>

            <div className="quran-sheet-section">
              <span className="quran-sheet-label">Focus timer level</span>
              <div className="quran-sheet-chips">
                {READING_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    className={`quran-sheet-chip ${lvl.id === activeLevelId ? 'active' : ''}`}
                    onClick={() => selectLevel(lvl.id)}
                  >
                    {lvl.badge} ({lvl.minutes}m)
                  </button>
                ))}
              </div>
            </div>

            <div className="quran-sheet-section">
              <span className="quran-sheet-label">Turn verse into today&apos;s goal</span>
              <button
                type="button"
                className="btn-lime-full"
                style={{ height: 44 }}
                onClick={() => onAddGoalToDay(current)}
              >
                {isAdded ? 'Added to today\'s goals' : `Add: ${current.suggestedGoal}`}
              </button>
            </div>

            <div className="quran-sheet-section" style={{ marginBottom: 0 }}>
              <QuranStatsPanel
                goalSubtitle={current.reference}
                ctaLabel="Back to Mushaf"
                onCtaClick={() => setSettingsOpen(false)}
                hasanatToday={hasanat}
                versesToday={versesReadToday}
                pagesToday={pagesReadToday}
              />
            </div>
          </div>
        </div>
      )}

      {/* Classical Library (Qaf) Search Sheet */}
      {searchOpen && (
        <div className="quran-sheet-overlay" role="dialog" aria-modal="true" aria-label="Search classical tafsir and library">
          <div className="quran-sheet-backdrop" onClick={() => setSearchOpen(false)} />
          <div className="quran-sheet-card">
            <div className="quran-sheet-header">
              <h2>Search tafsir &amp; classical texts</h2>
              <button
                type="button"
                className="quran-sheet-close"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="qaf-search-form"
              onSubmit={(e) => {
                e.preventDefault()
                runQafSearch(qafQuery)
              }}
            >
              <input
                type="search"
                className="qaf-search-input"
                value={qafQuery}
                onChange={(e) => setQafQuery(e.target.value)}
                placeholder="Search in English or Arabic (e.g. patience, الصبر)..."
              />
              <button
                type="submit"
                className="qaf-search-btn"
                disabled={qafLoading || !qafQuery.trim()}
              >
                {qafLoading ? <Loader2 size={15} className="spin-icon" /> : 'Search'}
              </button>
            </form>

            {topicPrompt && (
              <button
                type="button"
                className="qaf-quick-chip"
                style={{ marginTop: 10, marginBottom: 14 }}
                onClick={() => {
                  setQafQuery(topicPrompt.query)
                  runQafSearch(topicPrompt.query)
                }}
              >
                Try: {topicPrompt.label}
              </button>
            )}

            {qafError && (
              <div className="qaf-status-card qaf-status-error">
                <AlertCircle size={16} />
                <span>{qafError.message}</span>
              </div>
            )}

            {!qafLoading && qafHasSearched && !qafError && qafResults.length === 0 && (
              <div className="qaf-status-card">
                <span>No passages found for &ldquo;{lastSearchedQuery}&rdquo;.</span>
              </div>
            )}

            <div className="qaf-results-list" style={{ marginTop: 12 }}>
              {qafResults.map((passage) => {
                const isExpanded = Boolean(expandedPassages[passage.id])
                const pageLabel = formatPages(passage.pages)
                const ctx = contextMap[passage.id]
                const bookTitle = passage.book?.title || passage.book?.titleArabic || 'Classical text'
                const readerHref = passage.url || passage.turathUrl
                const englishCopy = passage.englishText || passage.englishSnippet

                return (
                  <article key={passage.id} className="qaf-result-card">
                    <div className="qaf-result-head">
                      <div className="qaf-result-headings">
                        <h3 className="qaf-book-title">{bookTitle}</h3>
                        {passage.author?.name && (
                          <p className="qaf-author-name">{passage.author.name}</p>
                        )}
                      </div>
                      {pageLabel && <span className="qaf-page-badge">{pageLabel}</span>}
                    </div>

                    {englishCopy && (
                      <p className="tafsir-text" style={{ marginBottom: 8 }}>
                        {isExpanded ? englishCopy : trimSnippet(englishCopy, 220)}
                      </p>
                    )}

                    <p className="qaf-arabic-text" dir="rtl" lang="ar">
                      {isExpanded ? passage.text : trimSnippet(passage.text, 220)}
                    </p>

                    <div className="qaf-result-footer">
                      <button
                        type="button"
                        className="qaf-context-btn"
                        onClick={() =>
                          setExpandedPassages((prev) => ({
                            ...prev,
                            [passage.id]: !isExpanded,
                          }))
                        }
                      >
                        {isExpanded ? 'Show less' : 'Show more'}
                      </button>

                      {passage.id && (
                        <button
                          type="button"
                          className="qaf-context-btn"
                          onClick={() => handleToggleContext(passage)}
                        >
                          {ctx?.loading ? 'Loading…' : ctx?.expanded ? 'Hide context' : 'Read context'}
                        </button>
                      )}

                      {readerHref && (
                        <a
                          href={readerHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="qaf-ext-link"
                        >
                          Open <ExternalLink size={12} />
                        </a>
                      )}
                    </div>

                    {ctx?.expanded && !ctx.loading && (ctx.before.length > 0 || ctx.after.length > 0) && (
                      <div className="qaf-context-block" style={{ marginTop: 10 }}>
                        {ctx.before.map((p) => (
                          <p key={p.id} className="qaf-arabic-text qaf-arabic-context" dir="rtl" lang="ar">
                            {p.text}
                          </p>
                        ))}
                        {ctx.after.map((p) => (
                          <p key={p.id} className="qaf-arabic-text qaf-arabic-context" dir="rtl" lang="ar">
                            {p.text}
                          </p>
                        ))}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
