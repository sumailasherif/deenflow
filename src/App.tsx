import React, { useRef, useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { FloatingAiAgent } from './components/FloatingAiAgent'
import {
  DEFAULT_DAY_KEY,
  INITIAL_AI_MESSAGES,
  INITIAL_GOALS,
  INITIAL_RAMADAN_HABITS,
  INITIAL_SCHEDULE,
  QURAN_REFLECTIONS,
  WEEK_DAYS,
} from './data/initialData'
import { HomeScreen } from './screens/HomeScreen'
import { RamadanScreen } from './screens/RamadanScreen'
import { ReflectScreen } from './screens/ReflectScreen'
import { ScheduleScreen } from './screens/ScheduleScreen'
import { WelcomeScreen } from './screens/WelcomeScreen'
import {
  AiPlanItem,
  ChatMessage,
  DailyGoal,
  NavTab,
  QuranReflection,
  RamadanHabit,
  ReflectionTopic,
  ScheduleBlock,
  ScreenId,
} from './types'

const PREVIEW_SCREENS: { id: ScreenId; label: string }[] = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'home', label: 'Home' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'reflect', label: 'Reflect' },
  { id: 'ramadan', label: 'Ramadan' },
]

function buildSmartReply(prompt: string): { text: string; plan: AiPlanItem[] } {
  const lower = prompt.toLowerCase()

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
  const phoneRef = useRef<HTMLElement>(null)
  const [screen, setScreen] = useState<ScreenId>('welcome')
  const [aiOpen, setAiOpen] = useState<boolean>(false)
  const [goals, setGoals] = useState<DailyGoal[]>(INITIAL_GOALS)
  const [selectedDayKey, setSelectedDayKey] = useState<string>(DEFAULT_DAY_KEY)
  const [scheduleBlocks, setScheduleBlocks] = useState<ScheduleBlock[]>(INITIAL_SCHEDULE)
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_AI_MESSAGES)
  const [activeTopic, setActiveTopic] = useState<ReflectionTopic>('Patience')
  const [addedTopics, setAddedTopics] = useState<ReflectionTopic[]>([])
  const [ramadanHabits, setRamadanHabits] = useState<RamadanHabit[]>(INITIAL_RAMADAN_HABITS)
  const [pagesReadToday, setPagesReadToday] = useState<number>(8)
  const [toast, setToast] = useState<string | null>(null)

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr))
    }, 2400)
  }

  const handleToggleGoal = (id: string) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? { ...g, done: !g.done } : g))
    )
  }

  const handleToggleRamadanHabit = (id: string) => {
    setRamadanHabits((prev) =>
      prev.map((h) => (h.id === id ? { ...h, done: !h.done } : h))
    )
  }

  const handleSendMessage = (text: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    }
    const reply = buildSmartReply(text)
    const aiMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      text: reply.text,
      plan: reply.plan,
    }
    setMessages((prev) => [...prev, userMsg, aiMsg])
  }

  const handleAddPlanToSchedule = (messageId: string, plan: AiPlanItem[]) => {
    const newBlocks: ScheduleBlock[] = plan.map((item) => ({
      id: `ai-${item.id}-${Date.now()}`,
      dayKey: selectedDayKey,
      time: item.time,
      title: item.task,
      subtitle: item.durationLabel,
      category: item.category,
    }))

    setScheduleBlocks((prev) => [...prev, ...newBlocks])
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, addedToSchedule: true } : m
      )
    )
    showToast(`Added ${plan.length} blocks to Today's schedule`)
  }

  const handleMakeLighter = (messageId: string) => {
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
  }

  const handleAddReflectionGoal = (reflection: QuranReflection) => {
    if (addedTopics.includes(reflection.topic)) return
    const newGoal: DailyGoal = {
      id: `ref-${reflection.topic}-${Date.now()}`,
      title: reflection.suggestedGoal,
      timeLabel: reflection.suggestedTime,
      done: false,
      category: 'adhkar',
    }
    setGoals((prev) => [...prev, newGoal])
    setAddedTopics((prev) => [...prev, reflection.topic])
    showToast('Added reflection goal to Home')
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
    setAiOpen(false)
    showToast('Demo state reset')
  }

  const activeNavTab: NavTab = screen === 'welcome' ? 'home' : screen

  return (
    <div className="app-shell">
      {/* Desktop-only screen jumper so we can inspect screens fast */}
      <div className="preview-bar" role="toolbar" aria-label="Screen preview switcher">
        {PREVIEW_SCREENS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`preview-pill ${screen === item.id && !aiOpen ? 'active' : ''}`}
            onClick={() => {
              setScreen(item.id)
              setAiOpen(false)
            }}
          >
            {item.label}
          </button>
        ))}
        <span className="preview-divider" />
        <button
          type="button"
          className={`preview-pill ${aiOpen ? 'active' : ''}`}
          onClick={() => {
            if (screen === 'welcome') setScreen('home')
            setAiOpen((prev) => !prev)
          }}
        >
          AI Agent
        </button>
        <button type="button" className="preview-pill" onClick={handleResetDemo}>
          Reset
        </button>
      </div>

      <main className="phone-frame" ref={phoneRef}>
        <div className="status-bar" aria-hidden="true">
          <span>9:41</span>
          <span>100%</span>
        </div>

        {screen === 'welcome' && (
          <WelcomeScreen
            onGetStarted={() => setScreen('home')}
            onSignIn={() => {
              setScreen('home')
              showToast('Signed in with demo account')
            }}
          />
        )}

        {screen === 'home' && (
          <HomeScreen
            goals={goals}
            onToggleGoal={handleToggleGoal}
            onOpenWelcome={() => {
              setAiOpen(false)
              setScreen('welcome')
            }}
          />
        )}

        {screen === 'schedule' && (
          <ScheduleScreen
            days={WEEK_DAYS}
            selectedDayKey={selectedDayKey}
            onSelectDay={setSelectedDayKey}
            blocks={scheduleBlocks}
          />
        )}

        {screen === 'reflect' && (
          <ReflectScreen
            reflections={QURAN_REFLECTIONS}
            activeTopic={activeTopic}
            onSelectTopic={setActiveTopic}
            addedTopics={addedTopics}
            onAddGoalToDay={handleAddReflectionGoal}
          />
        )}

        {screen === 'ramadan' && (
          <RamadanScreen
            habits={ramadanHabits}
            onToggleHabit={handleToggleRamadanHabit}
            pagesReadToday={pagesReadToday}
            dailyPageGoal={20}
            onLogPage={() => setPagesReadToday((p) => Math.min(20, p + 1))}
          />
        )}

        {screen !== 'welcome' && (
          <>
            <BottomNav
              activeTab={activeNavTab}
              onSelect={(tab) => {
                setScreen(tab)
                setAiOpen(false)
              }}
            />

            <FloatingAiAgent
              containerRef={phoneRef}
              isOpen={aiOpen}
              onOpen={() => setAiOpen(true)}
              onClose={() => setAiOpen(false)}
              messages={messages}
              onSendMessage={handleSendMessage}
              onAddPlanToSchedule={handleAddPlanToSchedule}
              onMakeLighter={handleMakeLighter}
            />
          </>
        )}

        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
