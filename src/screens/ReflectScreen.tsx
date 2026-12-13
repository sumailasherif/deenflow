import { ImmersiveReader } from './ImmersiveReader'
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
  Heart,
  Loader2,
  Pause,
  Play,
  Search,
  Volume2,
  X,
} from 'lucide-react'
import {
  FocusClockIcon,
  GuideCompassIcon,
  HasanatHeartIcon,
  QuranIcon,
  VersesStackIcon,
} from '../components/DeenflowIcons'
import { QuranProgressPanel } from '../components/QuranProgressPanel'
import { QuranMushafReader } from '../components/QuranMushafReader'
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
import { QuranStatsSummary } from '../lib/quranProgress'
import {
  fetchQuranChapter,
  fetchQuranChapters,
  QuranChapter,
  QuranReaderVerse,
} from '../lib/quranReaderApi'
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
  stats: QuranStatsSummary
  dailyVerseGoal: number
  lastReadReference: string
  lastReadVerseKey: string
  completedVerseKeys: string[]
  khatmVerseCount: number
  onCompleteVerse: (verseKey: string, reference: string) => void
  onRecordReadingTime: (seconds: number) => void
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
const RECITER_STORAGE_KEY = 'deenflow.quranReciter.v1'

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

const TOPIC_AUDIO_KEYS: Record<ReflectionTopic, string[]> = {
  Discipline: ['94:7', '94:8'],
  Patience: ['2:153'],
  Gratitude: ['14:7'],
  Time: ['103:1', '103:2', '103:3'],
}

function buildEveryAyahUrl(folder: string, verseKey: string): string {
  const [ch, vs] = verseKey.split(':')
  const surah = String(Number(ch) || 1).padStart(3, '0')
  const ayah = String(Number(vs) || 1).padStart(3, '0')
  return `https://everyayah.com/data/${folder}/${surah}${ayah}.mp3`
}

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

export const ReflectScreen: React.FC<ReflectScreenProps> = (props) => {
  const [immersive, setImmersive] = useState(false)
  return immersive
    ? <ImmersiveReader {...props} onBack={() => setImmersive(false)} />
    : <ReadingWorkspace {...props} onListen={() => setImmersive(true)} />
}

const ReadingWorkspace: React.FC<ReflectScreenProps & { onListen: () => void }> = ({
  onListen,
  reflections,
  activeTopic,
  onSelectTopic,
  addedTopics,
  onAddGoalToDay,
  dailyPageGoal,
  pagesReadToday,
  versesReadToday,
  hasanat,
  stats,
  dailyVerseGoal,
  lastReadReference,
  lastReadVerseKey,
  completedVerseKeys,
  khatmVerseCount,
  onCompleteVerse,
  onRecordReadingTime,
  onEarnHasanat,
}) => {
  const [activeView, setActiveView] = useState<'read' | 'mushaf' | 'stats'>('read')
  const [chapters, setChapters] = useState<QuranChapter[]>([])
  const [chaptersLoading, setChaptersLoading] = useState(false)
  const [chapterVerses, setChapterVerses] = useState<QuranReaderVerse[]>([])
  const [selectedChapterId, setSelectedChapterId] = useState(() => {
    const chapterId = Number(lastReadVerseKey.split(':')[0])
    return chapterId >= 1 && chapterId <= 114 ? chapterId : 2
  })
  const [readerFocusVerseKey, setReaderFocusVerseKey] = useState(lastReadVerseKey || '2:1')
  const [readerLoading, setReaderLoading] = useState(false)
  const [readerError, setReaderError] = useState<string | null>(null)
  const [translationVisible, setTranslationVisible] = useState(true)
  const [chaptersRetry, setChaptersRetry] = useState(0)
  const [chapterRetry, setChapterRetry] = useState(0)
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
  const [arabicScale, setArabicScale] = useState<number>(26)
  const [bookmarked, setBookmarked] = useState<ReflectionTopic[]>(['Patience'])
  const [hearted, setHearted] = useState<ReflectionTopic[]>([])
  const [reciterId, setReciterId] = useState<string>(() => {
    try {
      return window.localStorage.getItem(RECITER_STORAGE_KEY) || QURAN_RECITERS[0].id
    } catch {
      return QURAN_RECITERS[0].id
    }
  })
  const [audioPlaying, setAudioPlaying] = useState<boolean>(false)
  const [audioLoading, setAudioLoading] = useState<boolean>(false)
  const [audioError, setAudioError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const readerAudioRef = useRef<HTMLAudioElement | null>(null)
  const [readerAudioState, setReaderAudioState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle')
  const [readerAudioVerseKey, setReaderAudioVerseKey] = useState<string | null>(null)
  const [readerAudioError, setReaderAudioError] = useState<string | null>(null)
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
  const dailyVerseTarget = dailyVerseGoal
  const dailyVersePct = Math.min(100, Math.round((versesReadToday / dailyVerseTarget) * 100))

  useEffect(() => {
    if (activeView !== 'mushaf' || chapters.length > 0) return
    let cancelled = false
    setChaptersLoading(true)
    setReaderError(null)
    fetchQuranChapters()
      .then((result) => {
        if (!cancelled) setChapters(result)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setReaderError(
            error instanceof Error ? error.message : 'Could not load the Qur’an chapter list.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setChaptersLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [activeView, chapters.length, chaptersRetry])

  useEffect(() => {
    if (activeView !== 'mushaf' || chapters.length === 0) return
    let cancelled = false
    setReaderLoading(true)
    setReaderError(null)
    fetchQuranChapter(selectedChapterId)
      .then((result) => {
        if (!cancelled) setChapterVerses(result)
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setChapterVerses([])
          setReaderError(
            error instanceof Error ? error.message : 'Could not load this Qur’an chapter.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setReaderLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [activeView, chapters.length, selectedChapterId, chapterRetry])

  useEffect(() => {
    if (!timerRunning) return
    const id = window.setInterval(() => {
      onRecordReadingTime(1)
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false)
          onEarnHasanat(
            activeLevel.reward,
            0,
            `${activeLevel.label} complete · +${activeLevel.reward} hasanat`
          )
          return activeLevel.minutes * 60
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [timerRunning, activeLevel, onEarnHasanat, onRecordReadingTime])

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

  const isHearted = hearted.includes(current.topic)
  const heartCount = 573 + (isHearted ? 1 : 0)

  const toggleHeart = () => {
    setHearted((prev) =>
      prev.includes(current.topic)
        ? prev.filter((t) => t !== current.topic)
        : [...prev, current.topic]
    )
  }

  const activeReciter =
    QURAN_RECITERS.find((r) => r.id === reciterId) ?? QURAN_RECITERS[0]

  const stopReaderAudio = () => {
    const audio = readerAudioRef.current
    if (audio) {
      audio.onplaying = null
      audio.onpause = null
      audio.onended = null
      audio.onerror = null
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      readerAudioRef.current = null
    }
    setReaderAudioState('idle')
    setReaderAudioVerseKey(null)
    setReaderAudioError(null)
  }

  const playReaderVerse = (verseKey: string) => {
    const currentAudio = readerAudioRef.current
    if (currentAudio) {
      currentAudio.onplaying = null
      currentAudio.onpause = null
      currentAudio.onended = null
      currentAudio.onerror = null
      currentAudio.pause()
    }

    const audio = new Audio(buildEveryAyahUrl(activeReciter.folder, verseKey))
    readerAudioRef.current = audio
    setReaderAudioVerseKey(verseKey)
    setReaderAudioState('loading')
    setReaderAudioError(null)

    audio.onplaying = () => {
      if (readerAudioRef.current === audio) setReaderAudioState('playing')
    }
    audio.onpause = () => {
      if (readerAudioRef.current === audio && !audio.ended) setReaderAudioState('paused')
    }
    audio.onended = () => {
      if (readerAudioRef.current !== audio) return
      const currentIndex = chapterVerses.findIndex((verse) => verse.verseKey === verseKey)
      const nextVerse = chapterVerses[currentIndex + 1]
      if (nextVerse) {
        playReaderVerse(nextVerse.verseKey)
      } else {
        readerAudioRef.current = null
        setReaderAudioState('idle')
        setReaderAudioVerseKey(null)
      }
    }
    audio.onerror = () => {
      if (readerAudioRef.current !== audio) return
      readerAudioRef.current = null
      setReaderAudioState('idle')
      setReaderAudioVerseKey(null)
      setReaderAudioError(`Could not stream ${activeReciter.shortName} right now.`)
    }

    audio.play().catch(() => {
      if (readerAudioRef.current !== audio) return
      readerAudioRef.current = null
      setReaderAudioState('idle')
      setReaderAudioVerseKey(null)
      setReaderAudioError('Audio could not start. Tap play again to retry.')
    })
  }

  const toggleReaderPlayback = () => {
    const audio = readerAudioRef.current
    if (!audio) return
    if (readerAudioState === 'playing') {
      audio.pause()
      setReaderAudioState('paused')
      return
    }
    if (readerAudioState === 'paused') {
      audio.play().catch(() => {
        setReaderAudioError('Audio could not resume. Tap play again to retry.')
      })
      return
    }
    if (readerAudioState === 'loading') stopReaderAudio()
  }

  const handleToggleReaderVerseAudio = (verseKey: string) => {
    if (readerAudioVerseKey === verseKey && readerAudioState !== 'idle') {
      toggleReaderPlayback()
      return
    }
    playReaderVerse(verseKey)
  }

  const handlePlayReaderChapter = () => {
    if (chapterVerses.length > 0) playReaderVerse(chapterVerses[0].verseKey)
  }

  const handleReaderReciterChange = (nextId: string) => {
    stopReaderAudio()
    handleReciterChange(nextId)
  }

  const openMushaf = () => {
    stopAudio()
    stopReaderAudio()
    const resumeKey = lastReadVerseKey || '2:1'
    const chapterId = Number(resumeKey.split(':')[0])
    setSelectedChapterId(chapterId >= 1 && chapterId <= 114 ? chapterId : 2)
    setReaderFocusVerseKey(resumeKey)
    setActiveView('mushaf')
  }

  const handleSelectReaderChapter = (chapterId: number) => {
    stopReaderAudio()
    setSelectedChapterId(chapterId)
    setReaderFocusVerseKey(`${chapterId}:1`)
  }

  const handleMarkReaderVerse = (verseKey: string) => {
    const chapter = chapters.find((item) => item.id === selectedChapterId)
    const reference = chapter
      ? `SURAH ${chapter.nameSimple.toUpperCase()} · ${verseKey}`
      : verseKey
    setReaderFocusVerseKey(verseKey)
    onCompleteVerse(verseKey, reference)
  }

  const handleReaderRetry = () => {
    if (chapters.length === 0) {
      setChaptersRetry((retry) => retry + 1)
      return
    }
    setChapterRetry((retry) => retry + 1)
  }

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current = null
    }
    setAudioPlaying(false)
    setAudioLoading(false)
  }

  useEffect(() => {
    stopAudio()
    setAudioError(null)
  }, [current.topic, reciterId])

  useEffect(() => {
    if (activeView === 'mushaf') return
    const audio = readerAudioRef.current
    if (audio) {
      audio.onplaying = null
      audio.onpause = null
      audio.onended = null
      audio.onerror = null
      audio.pause()
      readerAudioRef.current = null
    }
    setReaderAudioState('idle')
    setReaderAudioVerseKey(null)
  }, [activeView])

  useEffect(() => {
    return () => {
      stopAudio()
      const readerAudio = readerAudioRef.current
      if (readerAudio) {
        readerAudio.onplaying = null
        readerAudio.onpause = null
        readerAudio.onended = null
        readerAudio.onerror = null
        readerAudio.pause()
      }
    }
  }, [])

  const handleReciterChange = (nextId: string) => {
    setReciterId(nextId)
    try {
      window.localStorage.setItem(RECITER_STORAGE_KEY, nextId)
    } catch {
      // ignore storage errors
    }
  }

  const toggleAudio = () => {
    if (audioPlaying || audioLoading) {
      stopAudio()
      return
    }

    const keys = TOPIC_AUDIO_KEYS[current.topic] ?? [TOPIC_VERSE_KEYS[current.topic] || '2:153']
    const urls = keys.map((k) => buildEveryAyahUrl(activeReciter.folder, k))
    setAudioError(null)
    setAudioLoading(true)

    const playIndex = (idx: number) => {
      if (idx >= urls.length) {
        stopAudio()
        return
      }
      const audio = new Audio(urls[idx])
      audioRef.current = audio
      audio.oncanplay = () => {
        setAudioLoading(false)
        setAudioPlaying(true)
      }
      audio.onended = () => {
        playIndex(idx + 1)
      }
      audio.onerror = () => {
        stopAudio()
        setAudioError(`Could not stream ${activeReciter.shortName} right now.`)
      }
      audio.play().catch(() => {
        stopAudio()
        setAudioError('Tap again to allow audio playback.')
      })
    }

    playIndex(0)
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
              aria-selected={activeView === 'mushaf'}
              className={`view-seg-btn ${activeView === 'mushaf' ? 'active' : ''}`}
              onClick={openMushaf}
            >
              Mushaf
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
              <QuranProgressPanel
                goalSubtitle={`Read ${dailyVerseGoal} verses each day`}
                ctaLabel="Start reading"
                onCtaClick={openMushaf}
                stats={stats}
                dailyVerseGoal={dailyVerseGoal}
                khatmVerseCount={khatmVerseCount}
                lastReadLabel={lastReadReference || 'Not started yet'}
              />
            </div>
            <div className="col-12 col-lg-7">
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
        ) : activeView === 'mushaf' ? (
          <QuranMushafReader
            chapters={chapters}
            selectedChapterId={selectedChapterId}
            verses={chapterVerses}
            loading={readerLoading}
            error={readerError}
            chaptersLoading={chaptersLoading}
            focusVerseKey={readerFocusVerseKey}
            completedVerseKeys={completedVerseKeys}
            translationVisible={translationVisible}
            reciters={QURAN_RECITERS.map(({ id, name }) => ({ id, name }))}
            selectedReciterId={reciterId}
            audioState={readerAudioState}
            audioVerseKey={readerAudioVerseKey}
            audioError={readerAudioError}
            onSelectChapter={handleSelectReaderChapter}
            onMarkVerseRead={handleMarkReaderVerse}
            onToggleTranslation={() => setTranslationVisible((visible) => !visible)}
            onRetry={handleReaderRetry}
            onSelectReciter={handleReaderReciterChange}
            onPlayChapter={handlePlayReaderChapter}
            onTogglePlayback={toggleReaderPlayback}
            onToggleVerseAudio={handleToggleReaderVerseAudio}
          />
        ) : (
          <>
            <button type="button" className="schedule-chip-btn mb-3" onClick={onListen}>
              Listen with translations
            </button>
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
            {/* Quranly Premium Luminous Reading Stage (Frosted HUD + Elevated Mushaf + Calm Translation + Thumb Bar) */}
            <section className="quranly-stage" aria-label="Qur'an reading stage">
              <svg
                className="quranly-stage-orbits"
                viewBox="0 0 600 420"
                fill="none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M-40 320C120 120 340 40 640 150"
                  stroke="#60DEB8"
                  strokeWidth="1.2"
                  strokeOpacity="0.45"
                />
                <path
                  d="M40 440C220 220 420 150 660 280"
                  stroke="#DAF037"
                  strokeWidth="1"
                  strokeOpacity="0.3"
                />
              </svg>

              {/* Floating Dark Frosted Glass HUD Pill */}
              <div className="quranly-glass-hud">
                <div className="quranly-hud-pills">
                  <span className="quranly-hud-item">
                    <HasanatHeartIcon size={18} />
                    <span>{formatHasanatCount(hasanat)}</span>
                  </span>
                  <span className="quranly-hud-item">
                    <VersesStackIcon size={18} />
                    <span>{versesReadToday}/{dailyVerseTarget}</span>
                  </span>
                  <span className="quranly-hud-item">
                    <FocusClockIcon size={18} />
                    <span>{formatTimer(timerSeconds)}</span>
                  </span>
                </div>
                <button
                  type="button"
                  className={`level-timer-btn ${timerRunning ? 'running' : ''}`}
                  style={{ padding: '4px 10px', borderRadius: 99 }}
                  onClick={() => setTimerRunning((r) => !r)}
                >
                  {timerRunning ? <Pause size={12} /> : <Play size={12} />}
                  <span>{timerRunning ? 'Pause' : 'Focus'}</span>
                </button>
              </div>

              {/* Juz & Daily Verse Progress Strip */}
              <div className="quranly-juz-bar">
                <span>{activeLevel.label} · {dailyVersePct}% today</span>
                <span>{Math.max(0, dailyVerseTarget - versesReadToday)} verses left</span>
              </div>
              <div className="quranly-stage-progress">
                <div
                  className="quranly-stage-progress-fill"
                  style={{ width: `${dailyVersePct}%` }}
                />
              </div>

              {/* Elevated Crisp Ivory Mushaf Card */}
              <article className="quranly-mushaf-card">
                <div className="quranly-mushaf-header">
                  <div className="ivory-verse-controls">
                    <button
                      type="button"
                      className={`ivory-ctrl-btn ${audioPlaying ? 'playing' : ''}`}
                      onClick={toggleAudio}
                      aria-label={audioPlaying ? 'Pause Arabic recitation' : `Play Arabic recitation by ${activeReciter.name}`}
                      title={audioPlaying ? 'Pause recitation' : `Recite · ${activeReciter.name}`}
                    >
                      {audioLoading ? (
                        <Loader2 size={14} className="qaf-spin" />
                      ) : audioPlaying ? (
                        <Pause size={14} strokeWidth={2.3} />
                      ) : (
                        <Volume2 size={14} strokeWidth={2.2} />
                      )}
                    </button>
                    <select
                      className="ivory-reciter-select"
                      value={reciterId}
                      onChange={(e) => handleReciterChange(e.target.value)}
                      aria-label="Choose Qur'an reciter"
                      title={`Reciter: ${activeReciter.name}`}
                    >
                      {QURAN_RECITERS.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.shortName}
                        </option>
                      ))}
                    </select>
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
                  </div>

                  <span className="quranly-mushaf-ref">{current.reference}</span>

                  <div className="ivory-verse-controls">
                    <button
                      type="button"
                      className={`ivory-ctrl-btn ${isHearted ? 'hearted' : ''}`}
                      onClick={toggleHeart}
                      aria-label="Favorite ayah"
                      style={{ gap: 4 }}
                    >
                      <Heart size={13} strokeWidth={2.2} fill={isHearted ? 'currentColor' : 'none'} />
                      <span>{heartCount}</span>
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

                {audioError && (
                  <p className="ivory-audio-note" role="status">
                    {audioError}
                  </p>
                )}
              </article>

              {/* Calm Translation Directly on the Emerald Stage */}
              <div className="quranly-stage-translation">
                <blockquote className="quranly-stage-quote">
                  “{liveVerse?.translation || current.meaning}”
                </blockquote>
                <p className="quranly-stage-attr">
                  {liveVerse?.translatorName || 'Saheeh International'}
                </p>
              </div>

              {/* Thumb-Friendly Quranly Bottom Bar */}
              <div className="quranly-thumb-bar">
                <button
                  type="button"
                  className="quranly-thumb-arrow"
                  onClick={() => stepTopic(-1)}
                  aria-label="Previous ayah"
                >
                  <ArrowLeft size={17} strokeWidth={2.3} />
                </button>
                <button
                  type="button"
                  className="quranly-done-btn"
                  onClick={() => {
                    const verseKey = current.reference.match(/\b\d{1,3}:\d{1,3}\b/)?.[0]
                    if (verseKey) onCompleteVerse(verseKey, current.reference)
                    stepTopic(1)
                  }}
                >
                  <span>I&apos;m Done</span>
                  <span className="quranly-done-reward">+420 hasanat</span>
                </button>
                <button
                  type="button"
                  className="quranly-thumb-arrow"
                  onClick={() => stepTopic(1)}
                  aria-label="Next ayah"
                >
                  <ArrowRight size={17} strokeWidth={2.3} />
                </button>
              </div>
            </section>

            <section className="quran-progress-card" aria-label="Khatm verse tracker">
              <div className="section-row" style={{ marginBottom: 8 }}>
                <h2 className="section-title" style={{ fontSize: 17 }}>
                  Continue your khatm
                </h2>
                <span className="section-meta-lime">
                  {Math.min(khatmVerseCount, 6236).toLocaleString()} / 6,236 verses
                </span>
              </div>
              <p className="quran-goal-meta" style={{ marginBottom: 12 }}>
                Mark verses as read in the Mushaf tab to keep your khatm progress up to date.
              </p>
              <div className="progress-track" style={{ marginBottom: 14 }}>
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, Math.round((khatmVerseCount / 6236) * 100))}%`,
                  }}
                />
              </div>
              <div className="quran-progress-footer">
                <span className="quran-goal-meta">Today: {pagesReadToday} pages logged</span>
                <button type="button" className="btn-mini-lime" onClick={openMushaf}>
                  Open Mushaf
                </button>
              </div>
            </section>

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
                    const verseKey = current.reference.match(/\b\d{1,3}:\d{1,3}\b/)?.[0]
                    if (verseKey) onCompleteVerse(verseKey, current.reference)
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
