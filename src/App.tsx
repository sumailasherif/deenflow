import React, { useEffect, useState } from 'react';
import { BookHeart, BookOpen, CalendarDays, House, Moon, Sparkles } from 'lucide-react';
import { AiAssistantView } from './components/AiAssistantView';
import { DeenFlowLogo } from './components/DeenFlowLogo';
import { RamadanView } from './components/RamadanView';
import { ReflectionsView } from './components/ReflectionsView';
import { TodayView } from './components/TodayView';
import { ScheduleView } from './components/ScheduleView';
import {
  DEFAULT_PRAYER_TIMES,
  INITIAL_RAMADAN_HABITS,
  INITIAL_TASKS,
} from './data/seedData';
import {
  FlowTask,
  QuranReflection,
  RamadanHabit,
  SavedJournalEntry,
  TabId,
} from './types';

const STORAGE_KEY = 'deenflow_state_v1';
const ONBOARDING_KEY = 'deenflow_onboarding_v1';

interface PersistedState {
  tasks: FlowTask[];
  completedPrayers: Record<string, boolean>;
  quranPagesRead: number;
  quranGoalPages: number;
  ramadanMode: boolean;
  completedJuz: number[];
  ramadanHabits: RamadanHabit[];
  journalEntries: SavedJournalEntry[];
  streakDays: number;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // Fallback to initial seed state
  }
  return {
    tasks: INITIAL_TASKS,
    completedPrayers: { Fajr: true },
    quranPagesRead: 4,
    quranGoalPages: 10,
    ramadanMode: false,
    completedJuz: [1, 2, 3],
    ramadanHabits: INITIAL_RAMADAN_HABITS,
    journalEntries: [],
    streakDays: 5,
  };
}

export const App: React.FC = () => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [accountDemoNotice, setAccountDemoNotice] = useState(false);
  const [onboardingComplete, setOnboardingComplete] = useState(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) === 'complete' || localStorage.getItem(STORAGE_KEY) !== null;
    } catch { return false; }
  });

  useEffect(() => {
    if (!onboardingComplete) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, onboardingComplete]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const handleTogglePrayer = (id: string) => {
    setState((prev) => ({
      ...prev,
      completedPrayers: {
        ...prev.completedPrayers,
        [id]: !prev.completedPrayers[id],
      },
    }));
  };

  const handleToggleTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    }));
  };

  const handleAddTask = (task: Omit<FlowTask, 'id' | 'completed'>) => {
    const newTask: FlowTask = {
      ...task,
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completed: false,
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
    }));
    showToast(`Added to ${task.anchor} block`);
  };

  const handleAddMultipleTasks = (newTasks: Omit<FlowTask, 'id' | 'completed'>[]) => {
    const created: FlowTask[] = newTasks.map((t, i) => ({
      ...t,
      id: `ai-${Date.now()}-${i}`,
      completed: false,
    }));
    setState((prev) => ({
      ...prev,
      tasks: [...created, ...prev.tasks],
    }));
    showToast(
      created.length === 1
        ? `Added "${created[0].title.slice(0, 26)}…"`
        : `Added ${created.length} blocks to Today’s Flow`
    );
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const handleChangeQuranPages = (delta: number) => {
    setState((prev) => ({
      ...prev,
      quranPagesRead: Math.max(0, prev.quranPagesRead + delta),
    }));
  };

  const handleChangeQuranGoal = (goal: number) => {
    setState((prev) => ({
      ...prev,
      quranGoalPages: goal,
    }));
  };

  const handleToggleRamadanMode = () => {
    setState((prev) => {
      const next = !prev.ramadanMode;
      showToast(next ? 'Ramadan Mode Activated' : 'Switched to Standard Flow');
      return { ...prev, ramadanMode: next };
    });
  };

  const handleToggleJuz = (juz: number) => {
    setState((prev) => {
      const exists = prev.completedJuz.includes(juz);
      const nextJuz = exists
        ? prev.completedJuz.filter((j) => j !== juz)
        : [...prev.completedJuz, juz].sort((a, b) => a - b);
      return { ...prev, completedJuz: nextJuz };
    });
  };

  const handleToggleRamadanHabit = (id: string) => {
    setState((prev) => ({
      ...prev,
      ramadanHabits: prev.ramadanHabits.map((h) =>
        h.id === id ? { ...h, completed: !h.completed } : h
      ),
    }));
  };

  const enterDemo = (accountNotice = false) => {
    try { localStorage.setItem(ONBOARDING_KEY, 'complete'); } catch { /* Storage may be unavailable */ }
    setOnboardingComplete(true);
    setAccountDemoNotice(accountNotice);
    if (accountNotice) showToast('Sign-in is not connected. You are using this local demo.');
  };

  const handleSaveReflectionGoal = (
    reflection: QuranReflection,
    note: string,
    customGoal: string,
    task: Omit<FlowTask, 'id' | 'completed'>
  ) => {
    const newTask: FlowTask = {
      ...task,
      id: `ref-task-${Date.now()}`,
      completed: false,
    };
    const entry: SavedJournalEntry = {
      id: `journal-${Date.now()}`,
      reflectionId: reflection.id,
      reference: reflection.reference,
      note,
      goalTitle: customGoal,
      createdAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    };

    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      journalEntries: [entry, ...prev.journalEntries],
    }));
    showToast('Reflection turned into Today’s Goal');
  };

  return (
    <div className={`app-shell ${!onboardingComplete ? 'onboarding-shell' : ''}`} data-ramadan={state.ramadanMode ? 'true' : 'false'}>
      {!onboardingComplete ? (
        <section className="welcome-screen" aria-labelledby="welcome-title">
          <div className="welcome-inner">
            <h1 id="welcome-title" className="sr-only">Welcome to DeenFlow</h1>
            <div className="welcome-brand"><DeenFlowLogo size={82} showWordmark showTagline /></div>
            <div className="welcome-benefits" aria-label="What DeenFlow helps you do">
              <article className="welcome-benefit">
                <span className="welcome-benefit-icon"><CalendarDays size={23} /></span>
                <span><strong>Plan around prayer</strong><small>Daily schedules built around your salah times</small></span>
              </article>
              <article className="welcome-benefit">
                <span className="welcome-benefit-icon"><BookOpen size={23} /></span>
                <span><strong>Quran goals</strong><small>Set reading goals you can actually keep</small></span>
              </article>
              <article className="welcome-benefit">
                <span className="welcome-benefit-icon"><Sparkles size={23} /></span>
                <span><strong>AI guide</strong><small>Break goals into small, realistic steps</small></span>
              </article>
            </div>
            <div className="welcome-actions">
              <button type="button" className="btn-primary" onClick={() => enterDemo()}>Get started</button>
              <button type="button" className="welcome-account-action" onClick={() => enterDemo(true)}>I already have an account</button>
            </div>
            <p className="welcome-note">Your day stays on this device. Account sign-in is not connected.</p>
          </div>
        </section>
      ) : <>
      {accountDemoNotice && <div className="demo-notice" role="status">
        <span>Sign-in is not connected. You’re now in the local demo; your progress stays on this device.</span>
        <button type="button" onClick={() => setAccountDemoNotice(false)} aria-label="Dismiss demo notice">×</button>
      </div>}

      {/* Main Active Tab View */}
      <main className="app-main">
        {activeTab === 'today' && (
          <TodayView
            prayers={DEFAULT_PRAYER_TIMES}
            completedPrayers={state.completedPrayers}
            onTogglePrayer={handleTogglePrayer}
            tasks={state.tasks}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddTask}
            onDeleteTask={handleDeleteTask}
            quranPagesRead={state.quranPagesRead}
            quranGoalPages={state.quranGoalPages}
            onChangeQuranPages={handleChangeQuranPages}
            onChangeQuranGoal={handleChangeQuranGoal}
            ramadanMode={state.ramadanMode}
            streakDays={state.streakDays}
            onOpenAi={() => setActiveTab('ai')}
          />
        )}
        {activeTab === 'schedule' && (
          <ScheduleView prayers={DEFAULT_PRAYER_TIMES} tasks={state.tasks} ramadanMode={state.ramadanMode} onToggleTask={handleToggleTask} />
        )}

        {activeTab === 'reflect' && (
          <ReflectionsView
            journalEntries={state.journalEntries}
            onSaveReflectionGoal={handleSaveReflectionGoal}
          />
        )}

        {activeTab === 'ai' && (
          <AiAssistantView
            ramadanMode={state.ramadanMode}
            onAddTasks={handleAddMultipleTasks}
          />
        )}

        {activeTab === 'ramadan' && (
          <RamadanView
            ramadanMode={state.ramadanMode}
            onToggleRamadanMode={handleToggleRamadanMode}
            completedJuz={state.completedJuz}
            onToggleJuz={handleToggleJuz}
            ramadanHabits={state.ramadanHabits}
            onToggleHabit={handleToggleRamadanHabit}
            quranPagesRead={state.quranPagesRead}
            quranGoalPages={state.quranGoalPages}
          />
        )}
      </main>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {/* Bottom Mobile Navigation */}
      <nav className="bottom-nav" aria-label="Main navigation">
        <button
          type="button"
          className={`nav-btn ${activeTab === 'today' ? 'active' : ''}`}
          onClick={() => setActiveTab('today')}
        >
          <span className="nav-icon-wrap"><House size={20} /></span>
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeTab === 'schedule' ? 'active' : ''}`}
          onClick={() => setActiveTab('schedule')}
          aria-current={activeTab === 'schedule' ? 'page' : undefined}
        >
          <span className="nav-icon-wrap"><CalendarDays size={20} /></span>
          <span>Schedule</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          <span className="nav-icon-wrap">
            <Sparkles size={20} />
          </span>
          <span>AI</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeTab === 'reflect' ? 'active' : ''}`}
          onClick={() => setActiveTab('reflect')}
        >
          <span className="nav-icon-wrap">
            <BookHeart size={20} />
          </span>
          <span>Reflect</span>
        </button>

        <button
          type="button"
          className={`nav-btn ${activeTab === 'ramadan' ? 'active' : ''}`}
          onClick={() => setActiveTab('ramadan')}
        >
          <span className="nav-icon-wrap">
            <Moon size={20} />
          </span>
          <span>Ramadan</span>
        </button>
      </nav>
      </>}
    </div>
  );
};

export default App;
