import React, { useEffect, useRef, useState } from 'react'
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
  fetchGoogleEventsForDay,
  getGoogleClientId,
  pushSingleBlockToGoogleCalendar,
  requestGoogleCalendarToken,
  saveGoogleClientId,
} from './lib/googleCalendar'
import {
  fetchQuranReflections,
  insertDailyGoalInDb,
  insertScheduleBlocksInDb,
  loadUserWorkspace,
  syncRamadanLogInDb,
  updateGoalDoneInDb,
  upsertUserProfile,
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

export const App: React.FC = () => {
  const workspaceRef = useRef<HTMLDivElement>(null)
  const { screen, deviceTier, aiOpen, setAiOpen, navigate } = useDeviceNav('welcome')
  const { theme, toggleTheme } = useTheme()
  const pwa = usePwaInstall()

  const [userProfile, setUserProfile] = useState<AuthUserProfile | null>(null)
  const [reflections, setReflections] = useState<QuranReflection[]>(QURAN_REFLECTIONS)
  const [goals, setGoals] = useState<DailyGoal[]>(INITIAL_GOALS)
  const [selectedDayKey, setSelectedDayKey] = useState<string>(DEFAULT_DAY_KEY)
  const [scheduleBlocks, setScheduleBlocks] = useState<ScheduleBlock[]>(INITIAL_SCHEDULE)
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_AI_MESSAGES)
  const [activeTopic, setActiveTopic] = useState<ReflectionTopic>('Patience')
  const [addedTopics, setAddedTopics] = useState<ReflectionTopic[]>([])
  const [ramadanHabits, setRamadanHabits] = useState<RamadanHabit[]>(INITIAL_RAMADAN_HABITS)
  const [pagesReadToday, setPagesReadToday] = useState<number>(8)
  const [dailyPageGoal, setDailyPageGoal] = useState<number>(2)
  const [versesReadToday, setVersesReadToday] = useState<number>(10)
  const [hasanat, setHasanat] = useState<number>(8400)
  const [circleFriends, setCircleFriends] = useState<CircleFriend[]>(INITIAL_CIRCLE_FRIENDS)
  const [aiLoading, setAiLoading] = useState<boolean>(false)
  const [gcalToken, setGcalToken] = useState<string | null>(null)
  const [gcalSyncing, setGcalSyncing] = useState<boolean>(false)
  const [gcalLastSynced, setGcalLastSynced] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 2400)
  }

  // Load curated reflections from Supabase on mount
  useEffect(() => {
    fetchQuranReflections().then(setReflections)
  }, [])

  // Sync Supabase Auth session + hydrate user workspace from Postgres
  useEffect(() => {
    if (!supabase) return

    const hydrateUser = async (userId: string, email?: string, metaName?: string) => {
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
      setScheduleBlocks(ws.scheduleBlocks)
      setPagesReadToday(ws.pagesReadToday)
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
    }
    navigate('home')
  }

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setUserProfile(null)
    setGoals(INITIAL_GOALS)
    setScheduleBlocks(INITIAL_SCHEDULE)
    setRamadanHabits(INITIAL_RAMADAN_HABITS)
    setPagesReadToday(8)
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
    if (userProfile?.id) {
      updateGoalDoneInDb(id, nextDone)
    }
  }

  const handleToggleRamadanHabit = (id: string) => {
    setRamadanHabits((prev) => {
      const updated = prev.map((h) => (h.id === id ? { ...h, done: !h.done } : h))
      if (userProfile?.id) {
        syncRamadanLogInDb(userProfile.id, pagesReadToday, updated)
      }
      return updated
    })
  }

  const handleLogRamadanPage = () => {
    setPagesReadToday((prev) => {
      const next = Math.min(20, prev + 1)
      if (userProfile?.id) {
        syncRamadanLogInDb(userProfile.id, next, ramadanHabits)
      }
      return next
    })
  }

  const handleSendMessage = async (text: string) => {
    if (aiLoading) return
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
        schedule: scheduleBlocks.filter((b) => b.dayKey === selectedDayKey),
      })
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: reply.text,
        plan: reply.plan,
        notice: reply.notice,
      }
      setMessages((prev) => [...prev, aiMsg])
    } catch {
      const fallback = buildSmartReply(text)
      const aiMsg: ChatMessage = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: fallback.text,
        plan: fallback.plan,
        notice: 'Offline fallback — could not reach the DeenFlow AI API.',
      }
      setMessages((prev) => [...prev, aiMsg])
    } finally {
      setAiLoading(false)
    }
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
          return [...withoutDayGcal, ...googleEvents]
        })
        const now = new Date()
        setGcalLastSynced(
          `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
        )
      } catch {
        // silent background retry on next focus/interval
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

  const handleConnectGoogleCalendar = async (customClientId?: string) => {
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

  const handleDisconnectGoogleCalendar = () => {
    setGcalToken(null)
    setGcalLastSynced(null)
    setScheduleBlocks((prev) => prev.filter((b) => !b.id.startsWith('gcal-')))
    showToast('Disconnected Google Calendar')
  }

  const handleAddPlanToSchedule = async (messageId: string, plan: AiPlanItem[]) => {
    const draftBlocks: Omit<ScheduleBlock, 'id'>[] = plan.map((item) => ({
      dayKey: selectedDayKey,
      time: item.time,
      title: item.task,
      subtitle: item.durationLabel,
      category: item.category,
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
        showToast(
          gcalToken
            ? `Saved ${inserted.length} blocks & synced to Google Calendar`
            : `Saved ${inserted.length} blocks to your schedule`
        )
        return
      }
    }

    const localBlocks: ScheduleBlock[] = draftBlocks.map((b, idx) => ({
      ...b,
      id: `ai-${idx}-${Date.now()}`,
    }))
    setScheduleBlocks((prev) => [...prev, ...localBlocks])
    showToast(
      gcalToken
        ? `Added ${plan.length} blocks & synced to Google Calendar`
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
    }
    if (gcalToken) {
      pushSingleBlockToGoogleCalendar(gcalToken, draft).catch(() => {})
    }
    if (userProfile?.id) {
      const inserted = await insertScheduleBlocksInDb(userProfile.id, [draft], 'manual')
      if (inserted) {
        setScheduleBlocks((prev) => [...prev, ...inserted])
        showToast(gcalToken ? 'Added & synced to Google Calendar' : 'Added block to schedule')
        return
      }
    }
    setScheduleBlocks((prev) => [...prev, { ...draft, id: `blk-${Date.now()}` }])
    showToast(gcalToken ? 'Added & synced to Google Calendar' : 'Added block to schedule')
  }

  const handleEarnHasanat = (amount: number, versesDelta = 1, label?: string) => {
    setHasanat((prev) => {
      const nextHasanat = prev + amount
      setCircleFriends((friends) =>
        friends.map((f) =>
          f.isYou
            ? {
                ...f,
                hasanat: nextHasanat,
                versesToday: f.versesToday + versesDelta,
              }
            : f
        )
      )
      return nextHasanat
    })
    if (versesDelta > 0) {
      setVersesReadToday((prev) => prev + versesDelta)
    }
    showToast(label ?? `+${amount.toLocaleString()} hasanat logged`)
  }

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
    setPagesReadToday(8)
    setDailyPageGoal(2)
    setVersesReadToday(10)
    setHasanat(8400)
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
            gcalConnected={Boolean(gcalToken)}
            gcalSyncing={gcalSyncing}
            gcalLastSynced={gcalLastSynced}
            onConnectGoogle={handleConnectGoogleCalendar}
            onDisconnectGoogle={handleDisconnectGoogleCalendar}
            onOpenAi={() => setAiOpen(true)}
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
            onEarnHasanat={handleEarnHasanat}
          />
        )}

        {screen === 'ramadan' && (
          <RamadanScreen
            habits={ramadanHabits}
            onToggleHabit={handleToggleRamadanHabit}
            pagesReadToday={pagesReadToday}
            dailyPageGoal={20}
            onLogPage={handleLogRamadanPage}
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
