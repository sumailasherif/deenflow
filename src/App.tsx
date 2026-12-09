import React, { useEffect, useState } from 'react';
import { BookHeart, CalendarCheck2, Moon, Sparkles } from 'lucide-react';
import { AiAssistantView } from './components/AiAssistantView';
import { DeenFlowLogo } from './components/DeenFlowLogo';
import { RamadanView } from './components/RamadanView';
import { ReflectionsView } from './components/ReflectionsView';
import { TodayView } from './components/TodayView';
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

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
    <div className="app-shell" data-ramadan={state.ramadanMode ? 'true' : 'false'}>
      {/* Sticky Branded Header */}
      <header className="app-header">
        <DeenFlowLogo size={34} showWordmark showTagline />

        <button
          type="button"
          className={`ramadan-pill ${state.ramadanMode ? 'active' : ''}`}
          onClick={handleToggleRamadanMode}
          aria-pressed={state.ramadanMode}
        >
          <Moon size={13} />
          {state.ramadanMode ? 'Ramadan ON' : 'Ramadan'}
        </button>
      </header>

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
          <span className="nav-icon-wrap">
            <CalendarCheck2 size={20} />
          </span>
          <span>Today</span>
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
          className={`nav-btn ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          <span className="nav-icon-wrap">
            <Sparkles size={20} />
          </span>
          <span>Flow AI</span>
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
    </div>
  );
};

export default App;
