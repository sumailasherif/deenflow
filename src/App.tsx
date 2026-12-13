import { fetchGoogleEventsForDay, getGoogleClientId, pushSingleBlockToGoogleCalendar, requestGoogleCalendarToken, saveGoogleClientId } from './lib/browserCalendar'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthUserProfile } from './components/AuthModal'
import { FloatingAiAgent } from './components/FloatingAiAgent'
import { PwaInstallBanner } from './components/PwaInstallBanner'
import { ResponsiveNav } from './components/ResponsiveNav'
import {
  DEFAULT_DAY_KEY,
  INITIAL_AI_MESSAGES,
  INITIAL_CIRCLE_FRIENDS,
  INITIAL_GOALS,
  INITIAL_RAMADAN_HABITS,
  INITIAL_SCHEDULE,
  QURAN_REFLECTIONS,
  WEEK_DAYS,
} from './data/initialData'
import { useDeviceNav } from './hooks/useDeviceNav'
import { usePwaInstall } from './hooks/usePwaInstall'
import { useTheme } from './hooks/useTheme'
import { requestAiPlan } from './lib/backendApi'
import {
  addQuranActivity,
  mergeQuranPages,
  QuranActivityByDate,
  readQuranActivity,
  summarizeQuranActivity,
} from './lib/quranProgress'
import {
  completeGoogleCalendarConnection,
  disconnectGoogleCalendar,
  fetchGoogleCalendarClientId,
  getGoogleCalendarStatus,
  loadGoogleIdentityServices,
  requestGoogleCalendarAuthorizationCode,
  syncGoogleCalendarBlocks,
} from './lib/googleCalendar'
import {
  fetchQuranReflections,
  insertDailyGoalInDb,
  insertScheduleBlocksInDb,
  loadUserWorkspace,
  syncRamadanLogInDb,
  updateGoalDoneInDb,
  updateScheduleBlockTimeInDb,
  upsertUserProfile,
  fetchUserActivityDates,
} from './lib/deenflowDb'
import { supabase } from './lib/supabase'
import { HomeScreen } from './screens/HomeScreen'
import { RamadanScreen } from './screens/RamadanScreen'
import { ReflectScreen } from './screens/ReflectScreen'
import { ScheduleScreen } from './screens/ScheduleScreen'
import { WelcomeScreen } from './screens/WelcomeScreen'
import {
  AiPlanItem,
  ChatMessage,
  CircleFriend,
  DailyGoal,
  NavTab,
  QuranReflection,
  RamadanHabit,
  ReflectionTopic,
  ScheduleBlock,
  ScheduleBlockStatus,
} from './types'

function buildSmartReply(prompt: string): { text: string; plan: AiPlanItem[] } {
  const lower = prompt.toLowerCase()

  if (
    /\b(sad|down|depressed|anxious|anxiety|stressed|overwhelmed|tired|exhausted|lonely|upset|hurt|crying|struggling|not okay|bad day|hard day)\b/.test(
      lower
    )
  ) {
    return {
      text: "I'm really sorry you're feeling this way. Take a slow breath — you don't have to carry everything at once, and Allah is closer than we realize in heavy moments. If you want to talk about what's weighing on you, I'm here, or we can keep today extra gentle whenever you're ready.",
      plan: [],
    }
  }

  if (/^(hi|hey|hello|salam|salaam|assalam|assalamu\s+alaikum|good\s+(morning|afternoon|evening))[\s!.,?]*$/.test(lower.trim())) {
    return {
      text: 'Wa alaikum assalam! How are you feeling today? Tell me what is on your mind, or ask whenever you would like help planning your day around prayer times.',
      plan: [],
    }
  }

  if (lower.includes('work') || lower.includes('project') || lower.includes('deadline')) {
    return {
      text: "Let's protect your focus around salah so you make steady progress without burning out:",
      plan: [
        {
          id: `p-${Date.now()}-1`,
          slot: 'After Fajr',
          task: '10 min Quran & set top 1 priority',
          time: '05:35',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
        {
          id: `p-${Date.now()}-2`,
          slot: '09:30 – 11:30',
          task: 'Deep work block (no notifications)',
          time: '09:30',
          durationLabel: '2 hours · Work',
          category: 'work',
        },
        {
          id: `p-${Date.now()}-3`,
          slot: 'After Dhuhr',
          task: 'Admin, emails & quick wrap-up',
          time: '13:15',
          durationLabel: '45 min · Work',
          category: 'work',
        },
      ],
    }
  }

  if (lower.includes('quran') || lower.includes('surah') || lower.includes('memoriz')) {
    return {
      text: 'Small, consistent anchors around prayer make Quran goals much easier to keep:',
      plan: [
        {
          id: `p-${Date.now()}-1`,
          slot: 'After Fajr',
          task: '2 pages recitation with reflection',
          time: '05:30',
          durationLabel: '15 min · Quran',
          category: 'study',
        },
        {
          id: `p-${Date.now()}-2`,
          slot: 'After Asr',
          task: 'Listen & review 1 page',
          time: '16:10',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
        {
          id: `p-${Date.now()}-3`,
          slot: 'After Isha',
          task: 'Surah Al-Mulk before sleep',
          time: '20:45',
          durationLabel: '10 min · Quran',
          category: 'study',
        },
      ],
    }
  }

  return {
    text: "Here's a balanced, realistic plan anchored around your prayer times:",
    plan: [
      {
        id: `p-${Date.now()}-1`,
        slot: 'After Fajr',
        task: '15 min Quran & quiet start',
        time: '05:30',
        durationLabel: '15 min · Quran',
        category: 'study',
      },
      {
        id: `p-${Date.now()}-2`,
        slot: '10:00 – 11:30',
        task: 'Focused session on your main goal',
        time: '10:00',
        durationLabel: '90 min · Study',
        category: 'study',
      },
      {
        id: `p-${Date.now()}-3`,
        slot: 'After Asr',
        task: 'Light review & evening adhkar',
        time: '16:15',
        durationLabel: '30 min · Study',
        category: 'study',
      },
    ],
  }
}

const KHATM_PAGES_STORAGE_KEY = 'deenflow.quran.khatmPages.v1'
const TODAY_PAGES_STORAGE_KEY = 'deenflow.quran.todayPages.v1'
const LAST_READ_REFERENCE_STORAGE_KEY = 'deenflow.quran.lastReadReference.v1'
const LAST_READ_VERSE_KEY_STORAGE_KEY = 'deenflow.quran.lastReadVerseKey.v1'
const COMPLETED_VERSE_KEYS_STORAGE_KEY = 'deenflow.quran.completedVerseKeys.v1'
const RAMADAN_HABITS_STORAGE_KEY = 'deenflow.ramadan.habits.v1'
const SCHEDULE_STATE_STORAGE_KEY = 'deenflow.schedule.state.v1'
const DAILY_QURAN_VERSE_GOAL = 5

interface StoredScheduleState {
  id: string
  time: string
  status: ScheduleBlockStatus
}

function readScheduleState(): Record<string, StoredScheduleState> {
  try {
    const stored = window.localStorage.getItem(SCHEDULE_STATE_STORAGE_KEY)
    if (!stored) return {}
    const parsed = JSON.parse(stored) as StoredScheduleState[]
    return Object.fromEntries(
      parsed
        .filter(
          (entry) =>
            entry &&
            typeof entry.id === 'string' &&
            /^\d{2}:\d{2}$/.test(entry.time) &&
            ['planned', 'completed', 'skipped'].includes(entry.status)
        )
        .map((entry) => [entry.id, entry])
    )
  } catch {
    return {}
  }
}

function applyStoredScheduleState(blocks: ScheduleBlock[]): ScheduleBlock[] {
  const stored = readScheduleState()
  return blocks.map((block) => ({
    ...block,
    ...(stored[block.id] ? { time: stored[block.id].time, status: stored[block.id].status } : {}),
  }))
}

function timeToMinutes(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

function minutesToTime(totalMinutes: number): string {
  const safeMinutes = Math.max(0, Math.min(23 * 60 + 59, totalMinutes))
  return `${String(Math.floor(safeMinutes / 60)).padStart(2, '0')}:${String(
    safeMinutes % 60
  ).padStart(2, '0')}`
}

function getScheduleBlockDuration(block: ScheduleBlock): number {
  const hours = block.subtitle.match(/(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)/i)
  const minutes = block.subtitle.match(/(\d+)\s*(?:m|min|mins|minutes?)/i)
  const total =
    (hours ? Number(hours[1]) * 60 : 0) +
    (minutes ? Number(minutes[1]) : 0)
  return total > 0 ? Math.round(total) : 60
}

function scheduleBlocksConflict(
  block: ScheduleBlock,
  time: string,
  otherBlocks: ScheduleBlock[]
): boolean {
  const start = timeToMinutes(time)
  if (start === null) return true
  const end = start + getScheduleBlockDuration(block)
  return otherBlocks.some((other) => {
    if (other.id === block.id || (other.category !== 'prayer' && other.status !== 'planned')) {
      return false
    }
    const otherStart = timeToMinutes(other.time)
    if (otherStart === null) return true
    const otherEnd =
      otherStart + (other.category === 'prayer' ? 30 : getScheduleBlockDuration(other))
    return start < otherEnd && otherStart < end
  })
}

function buildLocalRebalancePlan(
  tasks: ScheduleBlock[],
  prayerBlocks: ScheduleBlock[]
): AiPlanItem[] {
  let cursor = 14 * 60 + 28
  const occupied: ScheduleBlock[] = [...prayerBlocks]
  const plan: AiPlanItem[] = []

  for (const task of tasks) {
    const duration = getScheduleBlockDuration(task)
    let candidate = cursor
    let attempts = 0
    while (candidate + duration <= 22 * 60 && attempts < 40) {
      const time = minutesToTime(candidate)
      if (!scheduleBlocksConflict(task, time, occupied)) {
        plan.push({
          id: `rebalance-${task.id}`,
          slot: time,
          task: task.title,
          time,
          durationLabel: task.subtitle || `${duration} min · Focus`,
          category: task.category,
        })
        occupied.push({ ...task, time, status: 'planned' })
        cursor = candidate + duration + 10
        break
      }
      const conflicts = occupied.filter((other) => {
        const otherStart = timeToMinutes(other.time)
        if (otherStart === null) return false
        const otherEnd =
          otherStart +
          (other.category === 'prayer' ? 30 : getScheduleBlockDuration(other))
        return candidate < otherEnd && otherStart < candidate + duration
      })
      const nextOpen = conflicts.reduce((next, other) => {
        const start = timeToMinutes(other.time) ?? next
        const end = start + (other.category === 'prayer' ? 30 : getScheduleBlockDuration(other))
        return Math.max(next, end + 10)
      }, candidate + 10)
      candidate = nextOpen
      attempts += 1
    }
  }

  return plan.length === tasks.length ? plan : []
}

function getLocalDateKey(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function readStoredPageCount(key: string): number {
  try {
    const value = Number(window.localStorage.getItem(key))
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
  } catch {
    return 0
  }
}

function readTodayPageCount(): number {
  try {
    const stored = window.localStorage.getItem(TODAY_PAGES_STORAGE_KEY)
    if (!stored) return 0
    const parsed = JSON.parse(stored) as { date?: string; pages?: number }
    return parsed.date === getLocalDateKey() && Number.isFinite(parsed.pages)
      ? Math.max(0, Math.floor(parsed.pages ?? 0))
      : 0
  } catch {
    return 0
  }
}

function readCompletedVerseKeys(): string[] {
  try {
    const stored = window.localStorage.getItem(COMPLETED_VERSE_KEYS_STORAGE_KEY)
    if (!stored) return []
    const parsed = JSON.parse(stored) as unknown
    if (!Array.isArray(parsed)) return []
    return [...new Set(parsed.filter(
      (key): key is string => typeof key === 'string' && /^\d{1,3}:\d{1,3}$/.test(key)
    ))]
  } catch {
    return []
  }
}

function readLastReadVerseKey(): string {
  try {
    const key = window.localStorage.getItem(LAST_READ_VERSE_KEY_STORAGE_KEY) ?? ''
    return /^\d{1,3}:\d{1,3}$/.test(key) ? key : ''
  } catch {
    return ''
  }
}

function readRamadanHabits(): RamadanHabit[] {
  try {
    const stored = window.localStorage.getItem(RAMADAN_HABITS_STORAGE_KEY)
    if (!stored) return INITIAL_RAMADAN_HABITS
    const parsed = JSON.parse(stored) as RamadanHabit[]
    return INITIAL_RAMADAN_HABITS.map((habit) => {
      const saved = parsed.find((item) => item.id === habit.id)
      return saved ? { ...habit, done: Boolean(saved.done) } : habit
    })
  } catch {
    return INITIAL_RAMADAN_HABITS
  }
}

export const App: React.FC = () => {
  const workspaceRef = useRef<HTMLDivElement>(null)
  const { screen, deviceTier, aiOpen, setAiOpen, navigate } = useDeviceNav('welcome')
  const { theme, toggleTheme } = useTheme()
  const pwa = usePwaInstall()

  const [userProfile, setUserProfile] = useState<AuthUserProfile | null>(null)
  const [reflections, setReflections] = useState<QuranReflection[]>(QURAN_REFLECTIONS)
  const [goals, setGoals] = useState<DailyGoal[]>(INITIAL_GOALS)
  const [activityDates, setActivityDates] = useState<string[] | null>(null)
  const [selectedDayKey, setSelectedDayKey] = useState<string>(DEFAULT_DAY_KEY)
  const [scheduleBlocks, setScheduleBlocks] = useState<ScheduleBlock[]>(() =>
    applyStoredScheduleState(INITIAL_SCHEDULE)
  )
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_AI_MESSAGES)
  const [activeTopic, setActiveTopic] = useState<ReflectionTopic>('Patience')
  const [addedTopics, setAddedTopics] = useState<ReflectionTopic[]>([])
  const [ramadanHabits, setRamadanHabits] = useState<RamadanHabit[]>(readRamadanHabits)
  const [quranActivityByDate, setQuranActivityByDate] = useState<QuranActivityByDate>(() =>
    readQuranActivity(getLocalDateKey(), readTodayPageCount())
  )
  const [completedVerseKeys, setCompletedVerseKeys] = useState<string[]>(readCompletedVerseKeys)
  const completedVerseKeysRef = useRef(completedVerseKeys)
  const [lastReadVerseKey, setLastReadVerseKey] = useState<string>(readLastReadVerseKey)
  const [lastReadReference, setLastReadReference] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LAST_READ_REFERENCE_STORAGE_KEY) ?? ''
    } catch {
      return ''
    }
  })
  const [khatmPagesRead, setKhatmPagesRead] = useState<number>(() =>
    readStoredPageCount(KHATM_PAGES_STORAGE_KEY)
  )
  const [dailyPageGoal, setDailyPageGoal] = useState<number>(2)
  const [circleFriends, setCircleFriends] = useState<CircleFriend[]>(INITIAL_CIRCLE_FRIENDS)
  const [aiLoading, setAiLoading] = useState<boolean>(false)
  const [gcalToken, setGcalToken] = useState<string | null>(null)
  const [gcalSyncing, setGcalSyncing] = useState<boolean>(false)
  const [gcalLastSynced, setGcalLastSynced] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [googleCalendarClientId, setGoogleCalendarClientId] = useState<string | null>(null)
  const [googleIdentityReady, setGoogleIdentityReady] = useState(false)
  const [googleCalendarConnected, setGoogleCalendarConnected] = useState(false)
  const [googleCalendarEmail, setGoogleCalendarEmail] = useState<string | null>(null)
  const [googleCalendarSetupMessage, setGoogleCalendarSetupMessage] = useState<string | null>(null)
  const [googleCalendarSyncing, setGoogleCalendarSyncing] = useState(false)

  const todayKey = getLocalDateKey()
  const quranStats = useMemo(
    () => summarizeQuranActivity(quranActivityByDate, todayKey),
    [quranActivityByDate, todayKey]
  )
  const pagesReadToday = quranStats.today.pages
  const versesReadToday = quranStats.today.verses
  const hasanat = quranStats.today.hasanat

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 2400)
  }, [])

  useEffect(() => {
    let mounted = true
    void Promise.all([loadGoogleIdentityServices(), fetchGoogleCalendarClientId()]).then(
      ([ready, clientId]) => {
        if (!mounted) return
        setGoogleIdentityReady(ready)
        setGoogleCalendarClientId(clientId)
      }
    )
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    if (!userProfile?.id) {
      setGoogleCalendarConnected(false)
      setGoogleCalendarEmail(null)
      setGoogleCalendarSetupMessage(null)
      return
    }
    let mounted = true
    void getGoogleCalendarStatus()
      .then((status) => {
        if (!mounted) return
        setGoogleCalendarConnected(status.connected)
        setGoogleCalendarEmail(status.googleEmail ?? null)
        setGoogleCalendarSetupMessage(
          status.setupRequired ? status.error ?? 'Google Calendar database setup is required.' : null
        )
      })
      .catch(() => {
        if (!mounted) return
        setGoogleCalendarConnected(false)
        setGoogleCalendarEmail(null)
        setGoogleCalendarSetupMessage(null)
      })
    return () => {
      mounted = false
    }
  }, [userProfile?.id])

  const syncBlocksToGoogle = async (
    blockIds: string[]
  ): Promise<{ ok: boolean; synced: number; message?: string }> => {
    const savedIds = [...new Set(blockIds)].filter((id) => /^\d+$/.test(id))
    if (!googleCalendarConnected) {
      return { ok: false, synced: 0, message: 'Connect Google Calendar first.' }
    }
    if (!savedIds.length) {
      return { ok: false, synced: 0, message: 'Save the schedule to your account before syncing.' }
    }

    setGoogleCalendarSyncing(true)
    try {
      const result = await syncGoogleCalendarBlocks(savedIds)
      return {
        ok: result.failed.length === 0,
        synced: result.syncedBlockIds.length,
        message: result.failed[0]?.error,
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google Calendar could not sync these blocks.'
      if (message.toLowerCase().includes('reconnect')) {
        setGoogleCalendarConnected(false)
        setGoogleCalendarEmail(null)
      }
      return { ok: false, synced: 0, message }
    } finally {
      setGoogleCalendarSyncing(false)
    }
  }

  const handleConnectGoogleCalendar = async () => {
    if (!userProfile?.id) {
      showToast('Sign in to connect your own Google Calendar')
      navigate('welcome')
      return
    }
    if (!googleCalendarClientId) {
      showToast('Google Calendar setup is not finished for this app')
      return
    }
    if (!googleIdentityReady) {
      showToast('Google authorization is still loading. Please try again.')
      return
    }

    try {
      const code = await requestGoogleCalendarAuthorizationCode(googleCalendarClientId)
      const email = await completeGoogleCalendarConnection(code)
      setGoogleCalendarConnected(true)
      setGoogleCalendarEmail(email)
      setGoogleCalendarSetupMessage(null)
      showToast(`Google Calendar connected: ${email}`)
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not connect Google Calendar.'
      )
    }
  }

  const handleDisconnectGoogleCalendar = async () => {
    if (
      !window.confirm(
        'Disconnect DeenFlow from Google Calendar? Existing events will remain in Google Calendar.'
      )
    ) {
      return
    }
    try {
      await disconnectGoogleCalendar()
      setGoogleCalendarConnected(false)
      setGoogleCalendarEmail(null)
      setGoogleCalendarSetupMessage(null)
      showToast('Google Calendar disconnected')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not disconnect Google Calendar.')
    }
  }

  const handleSyncSelectedDay = async () => {
    const dayBlockIds = scheduleBlocks
      .filter((block) => block.dayKey === selectedDayKey)
      .map((block) => block.id)
    const result = await syncBlocksToGoogle(dayBlockIds)
    showToast(
      result.ok
        ? `Synced ${result.synced} blocks to Google Calendar`
        : result.message ?? 'Some blocks could not sync to Google Calendar.'
    )
  }

  useEffect(() => {
    try {
      window.localStorage.setItem(KHATM_PAGES_STORAGE_KEY, String(khatmPagesRead))
      window.localStorage.setItem('deenflow.quran.activity.v1', JSON.stringify(quranActivityByDate))
      window.localStorage.setItem(
        TODAY_PAGES_STORAGE_KEY,
        JSON.stringify({ date: getLocalDateKey(), pages: pagesReadToday })
      )
      window.localStorage.setItem(COMPLETED_VERSE_KEYS_STORAGE_KEY, JSON.stringify(completedVerseKeys))
      window.localStorage.setItem(LAST_READ_REFERENCE_STORAGE_KEY, lastReadReference)
      window.localStorage.setItem(LAST_READ_VERSE_KEY_STORAGE_KEY, lastReadVerseKey)
      window.localStorage.setItem(RAMADAN_HABITS_STORAGE_KEY, JSON.stringify(ramadanHabits))
    } catch {
      // Keep the current session usable if browser storage is unavailable.
    }
  }, [
    completedVerseKeys,
    khatmPagesRead,
    lastReadReference,
    lastReadVerseKey,
    pagesReadToday,
    quranActivityByDate,
    ramadanHabits,
  ])

  useEffect(() => {
    completedVerseKeysRef.current = completedVerseKeys
  }, [completedVerseKeys])

  useEffect(() => {
    try {
      window.localStorage.setItem(
        SCHEDULE_STATE_STORAGE_KEY,
        JSON.stringify(
          scheduleBlocks.map((block) => ({
            id: block.id,
            time: block.time,
            status: block.status ?? 'planned',
          }))
        )
      )
    } catch {
      // Schedule edits stay available for the current session without browser storage.
    }
  }, [scheduleBlocks])

  // Load curated reflections from Supabase on mount
  useEffect(() => {
    fetchQuranReflections().then(setReflections)
  }, [])

  // Sync Supabase Auth session + hydrate user workspace from Postgres
  useEffect(() => {
    if (!supabase) return

    const hydrateUser = async (userId: string, email?: string, metaName?: string) => {
      setActivityDates(null)
      const ws = await loadUserWorkspace(userId)
      const resolvedName =
        ws.profile?.display_name ||
        metaName ||
        (email ? email.split('@')[0] : 'Friend')

      setUserProfile({
        id: userId,
        name: resolvedName,
        email: email ?? '',
        focusAreas: ws.profile?.focus_areas ?? [],
      })
      setGoals(ws.goals)
      setActivityDates(ws.activityDates)
      setScheduleBlocks(applyStoredScheduleState(ws.scheduleBlocks))
      setQuranActivityByDate((prev) =>
        mergeQuranPages(prev, getLocalDateKey(), ws.pagesReadToday)
      )
      if (ws.ramadanHabits) {
        setRamadanHabits(ws.ramadanHabits)
      }
      if (ws.aiMessages && ws.aiMessages.length > 0) {
        setMessages(ws.aiMessages)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user
      if (user) {
        hydrateUser(
          user.id,
          user.email,
          user.user_metadata?.display_name as string | undefined
        )
      }
    })

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user
      if (user) {
        hydrateUser(
          user.id,
          user.email,
          user.user_metadata?.display_name as string | undefined
        )
      } else {
        setUserProfile(null)
        setActivityDates([])
      }
    })

    return () => {
      authSub.subscription.unsubscribe()
    }
  }, [])

  const handleCompleteAuth = async (profile: AuthUserProfile) => {
    setUserProfile(profile)
    if (profile.id) {
      await upsertUserProfile(profile.id, profile.name, profile.focusAreas)
      setActivityDates(await fetchUserActivityDates(profile.id))
    }
    navigate('home')
  }

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setUserProfile(null)
    setActivityDates([])
    setGoals(INITIAL_GOALS)
    setScheduleBlocks(INITIAL_SCHEDULE)
    setRamadanHabits(INITIAL_RAMADAN_HABITS)
    navigate('welcome')
    showToast('Signed out')
  }

  const handleToggleGoal = (id: string) => {
    let nextDone = false
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id === id) {
          nextDone = !g.done
          return { ...g, done: nextDone }
        }
        return g
      })
    )
    setCircleFriends((friends) =>
      friends.map((f) =>
        f.isYou
          ? {
              ...f,
              goalsCompletedWeek: Math.max(0, f.goalsCompletedWeek + (nextDone ? 1 : -1)),
              focusHoursWeek: Number(
                Math.max(0, f.focusHoursWeek + (nextDone ? 0.5 : -0.5)).toFixed(1)
              ),
              productivityStreak: nextDone ? f.productivityStreak : Math.max(1, f.productivityStreak),
            }
          : f
      )
    )
    const userId = userProfile?.id
    if (userId) {
      void updateGoalDoneInDb(id, nextDone).then(async () => {
        setActivityDates(await fetchUserActivityDates(userId))
      })
    }
  }

  const handleToggleRamadanHabit = (id: string) => {
    setRamadanHabits((prev) => {
      const updated = prev.map((h) => (h.id === id ? { ...h, done: !h.done } : h))
      const userId = userProfile?.id
      if (userId) {
        void syncRamadanLogInDb(userId, pagesReadToday, updated).then(
          async () => setActivityDates(await fetchUserActivityDates(userId))
        )
      }
      return updated
    })
  }

  const handleLogRamadanPage = () => {
    const next = pagesReadToday + 1
    setQuranActivityByDate((prev) =>
      addQuranActivity(prev, getLocalDateKey(), { pages: 1 })
    )
    const userId = userProfile?.id
    if (userId) {
      void syncRamadanLogInDb(userId, next, ramadanHabits).then(
        async () => setActivityDates(await fetchUserActivityDates(userId))
      )
    }
    setKhatmPagesRead((prev) => prev + 1)
    showToast('Page added to Qur’an khatm progress')
  }

  const handleSetScheduleBlockStatus = (blockId: string, status: ScheduleBlockStatus) => {
    const block = scheduleBlocks.find((item) => item.id === blockId)
    if (!block || block.category === 'prayer') return
    setScheduleBlocks((prev) =>
      prev.map((item) => (item.id === blockId ? { ...item, status } : item))
    )
  }

  const handleRescheduleBlock = async (blockId: string, time: string) => {
    const block = scheduleBlocks.find((item) => item.id === blockId)
    if (!block || block.category === 'prayer') return
    const sameDayBlocks = scheduleBlocks.filter((item) => item.dayKey === block.dayKey)
    if (scheduleBlocksConflict(block, time, sameDayBlocks)) {
      showToast('That time overlaps another block or a prayer anchor')
      return
    }

    setScheduleBlocks((prev) =>
      prev.map((item) => (item.id === blockId ? { ...item, time, status: 'planned' } : item))
    )

    if (userProfile?.id && /^\d+$/.test(blockId)) {
      const saved = await updateScheduleBlockTimeInDb(blockId, time)
      if (!saved) {
        showToast('Moved here, but account sync failed')
        return
      }
      if (googleCalendarConnected) {
        const sync = await syncBlocksToGoogle([blockId])
        showToast(
          sync.ok
            ? 'Block moved and Google Calendar updated'
            : sync.message ?? 'Block moved, but Google Calendar did not update'
        )
        return
      }
      showToast('Block rescheduled')
      return
    }
    showToast(
      googleCalendarConnected
        ? 'Moved locally; save to your account before syncing Google Calendar'
        : 'Block rescheduled'
    )
  }

  const handleSendMessage = async (text: string, rebalancesBlockIds?: string[]) => {
    if (aiLoading) return
    const rebalanceIds = rebalancesBlockIds?.slice() ?? undefined
    const rebalanceBlocks = rebalanceIds
      ?.map((id) => scheduleBlocks.find((block) => block.id === id))
      .filter(
        (block): block is ScheduleBlock =>
          Boolean(block && block.category !== 'prayer' && (block.status ?? 'planned') === 'planned')
      )
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    }
    setMessages((prev) => [...prev, userMsg])
    setAiLoading(true)

    try {
      const reply = await requestAiPlan({
        prompt: text,
        mode: 'plan',
        userName: userProfile?.name,
        focusAreas: userProfile?.focusAreas,
        goals,
        schedule: scheduleBlocks.filter(
          (block) =>
            block.dayKey === selectedDayKey &&
            (block.category === 'prayer' || (block.status ?? 'planned') === 'planned')
        ),
        previousPlan: rebalanceBlocks?.map((block) => ({
          id: block.id,
          slot: block.time,
          task: block.title,
          time: block.time,
          durationLabel: block.subtitle || '30 min · Focus',
          category: block.category,
        })),
      })
      const aiRebalancePlan = reply.plan.filter((item) => item.category !== 'prayer')
      const aiPlanMatchesTasks =
        Boolean(rebalanceIds?.length) &&
        reply.source === 'live' &&
        aiRebalancePlan.length === rebalanceBlocks?.length &&
        aiRebalancePlan.every(
          (item, index) =>
            item.task.trim().toLowerCase() === rebalanceBlocks?.[index]?.title.trim().toLowerCase() &&
            timeToMinutes(item.time) !== null
        )
      const replyPlan = rebalanceIds
        ? aiPlanMatchesTasks
          ? aiRebalancePlan
          : buildLocalRebalancePlan(
              rebalanceBlocks ?? [],
              scheduleBlocks.filter(
                (block) => block.dayKey === selectedDayKey && block.category === 'prayer'
              )
            )
        : reply.plan
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.text,
        plan: replyPlan,
        notice: rebalanceIds && !aiPlanMatchesTasks
          ? 'These times were arranged locally because the AI could not return the same unfinished tasks.'
          : reply.notice,
        rebalancesBlockIds: rebalanceIds,
      }
      setMessages((prev) => [...prev, aiMsg])
    } catch {
      const fallback = rebalanceIds
        ? {
            text: 'Here is a local suggestion for the unfinished focus blocks. Prayer anchors stay fixed.',
            plan: buildLocalRebalancePlan(
              rebalanceBlocks ?? [],
              scheduleBlocks.filter(
                (block) => block.dayKey === selectedDayKey && block.category === 'prayer'
              )
            ),
          }
        : buildSmartReply(text)
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: fallback.text,
        plan: fallback.plan,
        notice: 'Offline fallback — could not reach the DeenFlow AI API.',
        rebalancesBlockIds: rebalanceIds,
      }
      setMessages((prev) => [...prev, aiMsg])
    } finally {
      setAiLoading(false)
    }
  }

  const handleRebalanceSchedule = () => {
    const daySchedule = scheduleBlocks.filter((block) => block.dayKey === selectedDayKey)
    const remainingBlocks = daySchedule.filter(
      (block) => block.category !== 'prayer' && (block.status ?? 'planned') === 'planned'
    )
    if (remainingBlocks.length === 0) {
      showToast('No unfinished focus blocks to rebalance')
      return
    }

    const prayerAnchors = daySchedule
      .filter((block) => block.category === 'prayer')
      .map((block) => `${block.title} at ${block.time}`)
      .join(', ')
    const taskSummary = remainingBlocks
      .map((block) => `${block.title} (${block.subtitle || 'focus block'})`)
      .join('; ')
    const prompt = `REBALANCE ONLY THESE UNFINISHED TASKS: ${taskSummary}. Keep these prayer anchors fixed: ${prayerAnchors || 'none listed'}. Start after the current schedule marker at 14:18. Return the same tasks in the same order with realistic durations and times.`

    setAiOpen(true)
    void handleSendMessage(prompt, remainingBlocks.map((block) => block.id))
  }

  // Automatic live sync from Google Calendar whenever connected, switching days, focusing tab, or every 5 min
  useEffect(() => {
    if (!gcalToken) return
    let cancelled = false

    const syncSelectedDay = async () => {
      setGcalSyncing(true)
      try {
        const googleEvents = await fetchGoogleEventsForDay(gcalToken, selectedDayKey)
        if (cancelled) return
        setScheduleBlocks((prev) => {
          const withoutDayGcal = prev.filter(
            (b) => !(b.dayKey === selectedDayKey && b.id.startsWith('gcal-'))
          )
          const imports = googleEvents.filter(event => !withoutDayGcal.some(block =>
            block.dayKey === event.dayKey && block.time === event.time && block.title === event.title
          ))
          return [...withoutDayGcal, ...imports]
        })
        const now = new Date()
        setGcalLastSynced(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        )
      } catch {
        if (!cancelled) showToast('Google Calendar could not refresh. Try reconnecting.')
      } finally {
        if (!cancelled) setGcalSyncing(false)
      }
    }

    syncSelectedDay()
    const intervalId = window.setInterval(syncSelectedDay, 5 * 60 * 1000)
    const onFocus = () => syncSelectedDay()
    window.addEventListener('focus', onFocus)

    return () => {
      cancelled = true
      window.clearInterval(intervalId)
      window.removeEventListener('focus', onFocus)
    }
  }, [gcalToken, selectedDayKey])

  const connectBrowserCalendar = async (customClientId?: string) => {
    const idToUse = (customClientId ?? getGoogleClientId()).trim()
    if (customClientId?.trim()) {
      saveGoogleClientId(customClientId.trim())
    }
    setGcalSyncing(true)
    try {
      const token = await requestGoogleCalendarToken(idToUse)
      setGcalToken(token)
      showToast('Google Calendar connected — auto-sync active')
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Calendar sign-in failed')
      throw err
    } finally {
      setGcalSyncing(false)
    }
  }

  const disconnectBrowserCalendar = () => {
    setGcalToken(null)
    setGcalLastSynced(null)
    setScheduleBlocks((prev) => prev.filter((b) => !b.id.startsWith('gcal-')))
    showToast('Disconnected Google Calendar')
  }

  useEffect(() => {
    setGcalToken(null)
    setGcalLastSynced(null)
    setScheduleBlocks(prev => prev.filter(b => !b.id.startsWith('gcal-')))
  }, [userProfile?.id])

  const handleAddPlanToSchedule = async (messageId: string, plan: AiPlanItem[]) => {
    const targetMessage = messages.find((message) => message.id === messageId)
    const rebalanceIds = targetMessage?.rebalancesBlockIds
    if (rebalanceIds?.length) {
      const sourceBlocks = rebalanceIds
        .map((id) => scheduleBlocks.find((block) => block.id === id))
        .filter(
          (block): block is ScheduleBlock =>
            Boolean(
              block &&
                block.category !== 'prayer' &&
                block.dayKey === selectedDayKey &&
                (block.status ?? 'planned') === 'planned'
            )
        )
      if (sourceBlocks.length !== rebalanceIds.length) {
        showToast('Some tasks changed. Rebalance the remaining blocks again.')
        return
      }

      const prayerBlocks = scheduleBlocks.filter(
        (block) => block.dayKey === selectedDayKey && block.category === 'prayer'
      )
      let suggestions = plan.filter((item) => item.category !== 'prayer').slice(0, sourceBlocks.length)
      const keepsTaskOrder =
        suggestions.length === sourceBlocks.length &&
        suggestions.every(
          (item, index) =>
            item.task.trim().toLowerCase() === sourceBlocks[index].title.trim().toLowerCase()
        )
      if (!keepsTaskOrder) {
        suggestions = buildLocalRebalancePlan(sourceBlocks, prayerBlocks)
      }
      if (suggestions.length !== sourceBlocks.length) {
        showToast('Could not find safe times for every unfinished block')
        return
      }

      let updates = sourceBlocks.map((block, index) => ({
        block,
        time: suggestions[index].time,
      }))
      const isSafe = (candidateUpdates: typeof updates) => {
        const candidateSchedule = scheduleBlocks.map((block) => {
          const update = candidateUpdates.find((item) => item.block.id === block.id)
          return update ? { ...block, time: update.time } : block
        })
        return candidateUpdates.every(({ block, time }) => {
          const minutes = timeToMinutes(time)
          return (
            minutes !== null &&
            minutes >= 14 * 60 + 18 &&
            !scheduleBlocksConflict(
              { ...block, time },
              time,
              candidateSchedule.filter((item) => item.dayKey === block.dayKey)
            )
          )
        })
      }
      if (!isSafe(updates)) {
        suggestions = buildLocalRebalancePlan(sourceBlocks, prayerBlocks)
        updates = sourceBlocks.map((block, index) => ({
          block,
          time: suggestions[index]?.time ?? block.time,
        }))
      }
      if (suggestions.length !== sourceBlocks.length || !isSafe(updates)) {
        showToast('These suggestions overlap a prayer or another block')
        return
      }

      setScheduleBlocks((prev) =>
        prev.map((block) => {
          const update = updates.find((item) => item.block.id === block.id)
          return update ? { ...block, time: update.time, status: 'planned' } : block
        })
      )
      const persistedBlockIds: string[] = []
      if (userProfile?.id) {
        const savedResults = await Promise.all(
          updates
            .filter(({ block }) => /^\d+$/.test(block.id))
            .map(async ({ block, time }) => ({
              id: block.id,
              saved: await updateScheduleBlockTimeInDb(block.id, time),
            }))
        )
        persistedBlockIds.push(
          ...savedResults.filter((result) => result.saved).map((result) => result.id)
        )
      }
      const allBlocksSaved = persistedBlockIds.length === updates.length
      const calendarSync =
        googleCalendarConnected && persistedBlockIds.length > 0
          ? await syncBlocksToGoogle(persistedBlockIds)
        : null
      setMessages((prev) =>
        prev.map((message) =>
          message.id === messageId ? { ...message, addedToSchedule: true } : message
        )
      )
      showToast(
        !allBlocksSaved
          ? 'Rebalanced here, but some blocks could not sync to your account'
          : calendarSync && !calendarSync.ok
            ? `Rebalanced schedule; Google Calendar did not sync all blocks`
            : `Rebalanced ${updates.length} focus blocks; prayer anchors stayed fixed`
      )
      return
    }

    const draftBlocks: Omit<ScheduleBlock, 'id'>[] = plan.map((item) => ({
      dayKey: selectedDayKey,
      time: item.time,
      title: item.task,
      subtitle: item.durationLabel,
      category: item.category,
      status: 'planned',
    }))

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, addedToSchedule: true } : m
      )
    )

    if (gcalToken) {
      Promise.all(
        draftBlocks.map((b) => pushSingleBlockToGoogleCalendar(gcalToken, b))
      ).catch(() => {})
    }

    if (userProfile?.id) {
      const inserted = await insertScheduleBlocksInDb(userProfile.id, draftBlocks, 'ai')
      if (inserted) {
        setScheduleBlocks((prev) => [...prev, ...inserted])
        if (googleCalendarConnected) {
          const calendarSync = await syncBlocksToGoogle(inserted.map((block) => block.id))
          showToast(
            calendarSync.ok
              ? `Saved and synced ${inserted.length} blocks`
              : 'Saved blocks; Google Calendar did not sync them'
          )
        } else {
          showToast(`Saved ${inserted.length} blocks to your schedule`)
        }
        return
      }
    }

    const localBlocks: ScheduleBlock[] = draftBlocks.map((b, idx) => ({
      ...b,
      id: `ai-${idx}-${Date.now()}`,
    }))
    setScheduleBlocks((prev) => [...prev, ...localBlocks])
    showToast(
      googleCalendarConnected
        ? 'Added locally; save to your account before syncing Google Calendar'
        : `Added ${plan.length} blocks to Today's schedule`
    )
  }

  const handleMakeLighter = async (messageId: string) => {
    if (aiLoading) return
    const targetMsg = messages.find((m) => m.id === messageId)
    setAiLoading(true)

    try {
      const reply = await requestAiPlan({
        prompt: 'Make this plan lighter and more gentle for today.',
        mode: 'lighter',
        userName: userProfile?.name,
        focusAreas: userProfile?.focusAreas,
        goals,
        schedule: scheduleBlocks.filter((b) => b.dayKey === selectedDayKey),
        previousPlan: targetMsg?.plan,
      })

      const lighterMsg: ChatMessage = {
        id: `light-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        isLighterVersion: true,
        plan: reply.plan,
        notice: reply.notice,
      }

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId ? { ...m, isLighterVersion: true } : m
        ),
        lighterMsg,
      ])
    } catch {
      const lighterMsg: ChatMessage = {
        id: `light-${Date.now()}`,
        role: 'assistant',
        text: "Let's dial it back so it feels sustainable today:",
        isLighterVersion: true,
        plan: [
          {
            id: `lp-${Date.now()}-1`,
            slot: 'After Fajr',
            task: 'Al-Kahf · 1–2 pages',
            time: '05:35',
            durationLabel: '10 min · Quran',
            category: 'study',
          },
          {
            id: `lp-${Date.now()}-2`,
            slot: '10:00 – 11:30',
            task: 'Focused exam revision',
            time: '10:00',
            durationLabel: '90 min · Study',
            category: 'study',
          },
          {
            id: `lp-${Date.now()}-3`,
            slot: 'After Asr',
            task: '3 practice questions & rest',
            time: '16:15',
            durationLabel: '25 min · Study',
            category: 'study',
          },
        ],
      }

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId ? { ...m, isLighterVersion: true } : m
        ),
        lighterMsg,
      ])
    } finally {
      setAiLoading(false)
    }
  }

  const handleAddReflectionGoal = async (reflection: QuranReflection) => {
    if (addedTopics.includes(reflection.topic)) return
    setAddedTopics((prev) => [...prev, reflection.topic])

    const draftGoal: Omit<DailyGoal, 'id'> = {
      title: reflection.suggestedGoal,
      timeLabel: reflection.suggestedTime,
      done: false,
      category: 'adhkar',
    }

    if (userProfile?.id) {
      const inserted = await insertDailyGoalInDb(userProfile.id, draftGoal)
      if (inserted) {
        setGoals((prev) => [...prev, inserted])
        showToast('Saved reflection goal to Home')
        return
      }
    }

    setGoals((prev) => [
      ...prev,
      { ...draftGoal, id: `ref-${reflection.topic}-${Date.now()}` },
    ])
    showToast('Added reflection goal to Home')
  }

  const handleAddQuickGoal = async (title: string) => {
    const draftGoal: Omit<DailyGoal, 'id'> = {
      title,
      timeLabel: 'Today',
      done: false,
      category: 'study',
    }
    if (userProfile?.id) {
      const inserted = await insertDailyGoalInDb(userProfile.id, draftGoal)
      if (inserted) {
        setGoals((prev) => [...prev, inserted])
        showToast('Goal saved')
        return
      }
    }
    setGoals((prev) => [...prev, { ...draftGoal, id: `goal-${Date.now()}` }])
    showToast('Added goal to Today')
  }

  const handleAddQuickBlock = async (time: string, title: string) => {
    const draft: Omit<ScheduleBlock, 'id'> = {
      dayKey: selectedDayKey,
      time,
      title,
      subtitle: 'Focus block',
      category: 'study',
      status: 'planned',
    }
    if (gcalToken) {
      pushSingleBlockToGoogleCalendar(gcalToken, draft).catch(() => {})
    }
    if (userProfile?.id) {
      const inserted = await insertScheduleBlocksInDb(userProfile.id, [draft], 'manual')
      if (inserted) {
        setScheduleBlocks((prev) => [...prev, ...inserted])
        if (googleCalendarConnected) {
          const calendarSync = await syncBlocksToGoogle(inserted.map((block) => block.id))
          showToast(
            calendarSync.ok
              ? 'Block added and Google Calendar reminded'
              : 'Block added, but Google Calendar did not sync'
          )
        } else {
          showToast('Added block to schedule')
        }
        return
      }
    }
    setScheduleBlocks((prev) => [...prev, { ...draft, id: `blk-${Date.now()}` }])
    showToast(
      googleCalendarConnected
        ? 'Added locally; save to your account before syncing Google Calendar'
        : 'Added block to schedule'
    )
  }

  const handleEarnHasanat = useCallback((amount: number, versesDelta = 0, label?: string) => {
    setQuranActivityByDate((prev) =>
      addQuranActivity(prev, getLocalDateKey(), {
        hasanat: amount,
        verses: versesDelta,
      })
    )
    showToast(label ?? `+${amount.toLocaleString()} hasanat logged`)
  }, [showToast])

  const handleRecordReadingTime = useCallback((seconds: number) => {
    setQuranActivityByDate((prev) =>
      addQuranActivity(prev, getLocalDateKey(), { seconds })
    )
  }, [])

  const handleCompleteVerse = useCallback((verseKey: string, reference: string) => {
    if (!/^\d{1,3}:\d{1,3}$/.test(verseKey)) return
    setLastReadReference(reference)
    setLastReadVerseKey(verseKey)
    if (completedVerseKeysRef.current.includes(verseKey)) {
      showToast('This verse is already in your reading progress')
      return
    }

    const nextKeys = [...completedVerseKeysRef.current, verseKey]
    completedVerseKeysRef.current = nextKeys
    setCompletedVerseKeys(nextKeys)
    setQuranActivityByDate((prev) =>
      addQuranActivity(prev, getLocalDateKey(), { hasanat: 420, verses: 1 })
    )
    showToast('Verse recorded · +420 hasanat')
  }, [showToast])

  const handleAddCircleFriend = (friendName: string) => {
    const trimmed = friendName.trim()
    if (!trimmed) return
    const initials = trimmed
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
    const next: CircleFriend = {
      id: `fr-${Date.now()}`,
      name: trimmed,
      initials: initials || 'FR',
      streakDays: 1,
      productivityStreak: 1,
      versesToday: 0,
      hasanat: 0,
      focusHoursWeek: 0,
      goalsCompletedWeek: 0,
    }
    setCircleFriends((prev) => [...prev, next])
    showToast(`Added ${trimmed} to your circle`)
  }

  const handleSendSalam = (friendName: string) => {
    showToast(`Sent salam & dua nudge to ${friendName}`)
  }

  const handleResetDemo = () => {
    setGoals(INITIAL_GOALS)
    setSelectedDayKey(DEFAULT_DAY_KEY)
    setScheduleBlocks(INITIAL_SCHEDULE)
    setMessages(INITIAL_AI_MESSAGES)
    setActiveTopic('Patience')
    setAddedTopics([])
    setRamadanHabits(INITIAL_RAMADAN_HABITS)
    setQuranActivityByDate({})
    setKhatmPagesRead(0)
    completedVerseKeysRef.current = []
    setCompletedVerseKeys([])
    setLastReadVerseKey('')
    setLastReadReference('')
    setDailyPageGoal(2)
    setCircleFriends(INITIAL_CIRCLE_FRIENDS)
    setAiOpen(false)
    showToast('Demo state reset')
  }

  const activeNavTab: NavTab = screen === 'welcome' ? 'home' : screen

  return (
    <div
      className="responsive-shell"
      data-device-tier={deviceTier}
      data-screen={screen}
      ref={workspaceRef}
    >
      {screen !== 'welcome' && (
        <ResponsiveNav
          activeTab={activeNavTab}
          aiOpen={aiOpen}
          isSignedIn={Boolean(userProfile?.id)}
          theme={theme}
          onToggleTheme={toggleTheme}
          showInstallAction={!pwa.isInstalled}
          onInstallApp={pwa.openInstallPrompt}
          onSelect={(tab) => navigate(tab)}
          onToggleAi={() => setAiOpen((prev) => !prev)}
          onOpenWelcome={() => navigate('welcome')}
          onResetDemo={handleResetDemo}
          onSignOut={handleSignOut}
        />
      )}

      <main className="responsive-main">
        {screen === 'welcome' && (
          <WelcomeScreen
            theme={theme}
            onToggleTheme={toggleTheme}
            onCompleteAuth={handleCompleteAuth}
          />
        )}

        {screen === 'home' && (
          <HomeScreen
            userName={userProfile?.name}
            theme={theme}
            onToggleTheme={toggleTheme}
            goals={goals}
            dailyPageGoal={dailyPageGoal}
            onChangeDailyPageGoal={setDailyPageGoal}
            hasanat={hasanat}
            versesReadToday={versesReadToday}
            pagesReadToday={pagesReadToday}
            activityDates={activityDates}
            circleFriends={circleFriends}
            onAddFriend={handleAddCircleFriend}
            onSendSalam={handleSendSalam}
            onToggleGoal={handleToggleGoal}
            onAddGoal={handleAddQuickGoal}
            onOpenQuran={() => navigate('reflect')}
            onCopyInvite={() => showToast('Invite link copied — share with friends!')}
            onOpenWelcome={() => navigate('welcome')}
          />
        )}

        {screen === 'schedule' && (
          <ScheduleScreen
            days={WEEK_DAYS}
            selectedDayKey={selectedDayKey}
            onSelectDay={setSelectedDayKey}
            blocks={scheduleBlocks}
            onAddBlock={handleAddQuickBlock}
            onSetBlockStatus={handleSetScheduleBlockStatus}
            onRescheduleBlock={handleRescheduleBlock}
            onRebalance={handleRebalanceSchedule}
            useBrowserCalendar={!googleCalendarConnected && (!userProfile?.id || !googleCalendarClientId || !!gcalToken)}
            gcalConnected={Boolean(gcalToken)}
            gcalSyncing={gcalSyncing}
            gcalLastSynced={gcalLastSynced}
            onConnectGoogle={connectBrowserCalendar}
            onDisconnectGoogle={disconnectBrowserCalendar}
            googleCalendarConnected={googleCalendarConnected}
            googleCalendarEmail={googleCalendarEmail}
            googleCalendarConfigured={Boolean(googleCalendarClientId)}
            googleCalendarSetupMessage={googleCalendarSetupMessage}
            googleCalendarSyncing={googleCalendarSyncing}
            onConnectGoogleCalendar={handleConnectGoogleCalendar}
            onSyncGoogleCalendar={handleSyncSelectedDay}
            onDisconnectGoogleCalendar={handleDisconnectGoogleCalendar}
          />
        )}

        {screen === 'reflect' && (
          <ReflectScreen
            reflections={reflections}
            activeTopic={activeTopic}
            onSelectTopic={setActiveTopic}
            addedTopics={addedTopics}
            onAddGoalToDay={handleAddReflectionGoal}
            dailyPageGoal={dailyPageGoal}
            pagesReadToday={pagesReadToday}
            versesReadToday={versesReadToday}
            hasanat={hasanat}
            stats={quranStats}
            dailyVerseGoal={DAILY_QURAN_VERSE_GOAL}
            lastReadReference={lastReadReference}
            lastReadVerseKey={lastReadVerseKey}
            completedVerseKeys={completedVerseKeys}
            khatmVerseCount={completedVerseKeys.length}
            onCompleteVerse={handleCompleteVerse}
            onRecordReadingTime={handleRecordReadingTime}
            onEarnHasanat={handleEarnHasanat}
          />
        )}

        {screen === 'ramadan' && (
          <RamadanScreen
            habits={ramadanHabits}
            onToggleHabit={handleToggleRamadanHabit}
            pagesReadToday={pagesReadToday}
            dailyPageGoal={20}
            khatmPagesRead={khatmPagesRead}
            onLogPage={handleLogRamadanPage}
            onOpenQuran={() => navigate('reflect')}
          />
        )}
      </main>

      {screen !== 'welcome' && (
        <FloatingAiAgent
          containerRef={workspaceRef}
          isOpen={aiOpen}
          isLoading={aiLoading}
          onOpen={() => setAiOpen(true)}
          onClose={() => setAiOpen(false)}
          messages={messages}
          onSendMessage={handleSendMessage}
          onAddPlanToSchedule={handleAddPlanToSchedule}
          onMakeLighter={handleMakeLighter}
        />
      )}

      <PwaInstallBanner
        visible={pwa.showBanner}
        isIos={pwa.isIos}
        canPromptNatively={pwa.canPromptNatively}
        showGuide={pwa.showIosGuide}
        onInstall={pwa.triggerInstall}
        onDismiss={pwa.dismissBanner}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
