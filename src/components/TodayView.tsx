import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  Flame,
  Moon,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { FlowTask, PrayerAnchor, PrayerTime, TaskCategory } from '../types';

interface TodayViewProps {
  prayers: PrayerTime[];
  completedPrayers: Record<string, boolean>;
  onTogglePrayer: (id: string) => void;
  tasks: FlowTask[];
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<FlowTask, 'id' | 'completed'>) => void;
  onDeleteTask: (id: string) => void;
  quranPagesRead: number;
  quranGoalPages: number;
  onChangeQuranPages: (delta: number) => void;
  onChangeQuranGoal: (goal: number) => void;
  ramadanMode: boolean;
  streakDays: number;
  onOpenAi: () => void;
}

const ANCHOR_ORDER: PrayerAnchor[] = [
  'Suhoor',
  'Fajr',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
  'Taraweeh',
];

function getNextPrayer(prayers: PrayerTime[]): { prayer: PrayerTime; countdown: string } {
  const now = new Date();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  for (const p of prayers) {
    const [h, m] = p.time.split(':').map(Number);
    const pMins = h * 60 + m;
    if (pMins > currentMins) {
      const diff = pMins - currentMins;
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      return {
        prayer: p,
        countdown: hrs > 0 ? `in ${hrs}h ${mins}m` : `in ${mins}m`,
      };
    }
  }

  // Wrap to Fajr tomorrow
  const fajr = prayers[0];
  const [fh, fm] = fajr.time.split(':').map(Number);
  const diff = 24 * 60 - currentMins + (fh * 60 + fm);
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return {
    prayer: fajr,
    countdown: `in ${hrs}h ${mins}m`,
  };
}

export const TodayView: React.FC<TodayViewProps> = ({
  prayers,
  completedPrayers,
  onTogglePrayer,
  tasks,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  quranPagesRead,
  quranGoalPages,
  onChangeQuranPages,
  onChangeQuranGoal,
  ramadanMode,
  streakDays,
  onOpenAi,
}) => {
  const [selectedAnchor, setSelectedAnchor] = useState<'All' | PrayerAnchor>('All');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAnchor, setNewAnchor] = useState<PrayerAnchor>('Fajr');
  const [newCategory, setNewCategory] = useState<TaskCategory>('study');
  const [newDuration, setNewDuration] = useState(30);

  const { prayer: nextPrayer, countdown } = useMemo(() => getNextPrayer(prayers), [prayers]);

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((t) => (ramadanMode ? true : !t.ramadanOnly));
    if (selectedAnchor === 'All') {
      return [...filtered].sort(
        (a, b) => ANCHOR_ORDER.indexOf(a.anchor) - ANCHOR_ORDER.indexOf(b.anchor)
      );
    }
    return filtered.filter((t) => t.anchor === selectedAnchor);
  }, [tasks, ramadanMode, selectedAnchor]);

  const completedTasksCount = visibleTasks.filter((t) => t.completed).length;
  const prayersDoneCount = prayers.filter((p) => completedPrayers[p.id]).length;
  const quranPercent = Math.min(100, Math.round((quranPagesRead / Math.max(1, quranGoalPages)) * 100));

  const availableAnchors: ('All' | PrayerAnchor)[] = ramadanMode
    ? ['All', 'Suhoor', 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Taraweeh']
    : ['All', 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({
      title: newTitle.trim(),
      anchor: newAnchor,
      category: newCategory,
      durationMins: newDuration,
    });
    setNewTitle('');
    setShowAddForm(false);
  };

  return (
    <>
      {/* Hero Prayer & Daily Pulse Card */}
      <section className="card-hero">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                fontWeight: 600,
                color: ramadanMode ? 'var(--df-gold)' : 'var(--df-accent)',
                marginBottom: 6,
              }}
            >
              {ramadanMode ? <Moon size={13} /> : <Sparkles size={13} />}
              {ramadanMode ? 'Ramadan Flow Active' : 'Assalamu Alaikum'}
            </div>
            <h1 style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
              Next: {nextPrayer.label}{' '}
              <span style={{ color: 'var(--df-accent)', fontWeight: 700 }}>{nextPrayer.time}</span>
            </h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--df-text-muted)', marginTop: 4 }}>
              Starts {countdown} • {prayersDoneCount}/5 prayers logged today
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 10px',
              borderRadius: 999,
              background: 'rgba(2, 35, 26, 0.65)',
              border: '1px solid var(--df-border-strong)',
              fontSize: '0.76rem',
              fontWeight: 700,
              color: 'var(--df-accent)',
            }}
            title="Daily Consistency Streak"
          >
            <Flame size={14} />
            {streakDays}d
          </div>
        </div>

        {/* Interactive 5-Prayer Strip */}
        <div className="prayer-strip" role="group" aria-label="Daily prayers">
          {prayers.map((p) => {
            const isDone = Boolean(completedPrayers[p.id]);
            const isNext = p.id === nextPrayer.id && !isDone;
            return (
              <button
                key={p.id}
                type="button"
                className={`prayer-chip ${isNext ? 'next' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => onTogglePrayer(p.id)}
                title={`Tap to toggle ${p.label}`}
              >
                <span className="prayer-chip-name">{p.label}</span>
                <span className="prayer-chip-time">{p.time}</span>
                {isDone && (
                  <Check
                    size={12}
                    strokeWidth={3}
                    style={{ color: isNext ? '#03261d' : 'var(--df-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Quran Reading Goal Card */}
      <section className="card">
        <div className="section-header" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                background: 'var(--df-accent-soft)',
                color: 'var(--df-accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BookOpen size={17} />
            </div>
            <div>
              <div className="section-title">Daily Quran Goal</div>
              <div className="section-sub">
                {quranPagesRead} of {quranGoalPages} pages read ({quranPercent}%)
              </div>
            </div>
          </div>

          <select
            aria-label="Daily Quran page goal"
            className="select"
            style={{ width: 'auto', padding: '6px 10px', fontSize: '0.76rem' }}
            value={quranGoalPages}
            onChange={(e) => onChangeQuranGoal(Number(e.target.value))}
          >
            <option value={2}>2 pages</option>
            <option value={4}>4 pages</option>
            <option value={10}>10 pages</option>
            <option value={20}>1 Juz (20p)</option>
          </select>
        </div>

        <div className="progress-track" style={{ marginBottom: 12 }}>
          <div className="progress-fill" style={{ width: `${quranPercent}%` }} />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ flex: 1 }}
            onClick={() => onChangeQuranPages(-1)}
            disabled={quranPagesRead <= 0}
          >
            -1 page
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ flex: 1 }}
            onClick={() => onChangeQuranPages(1)}
          >
            +1 page
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ flex: 1.2, padding: '9px 12px', fontSize: '0.8rem' }}
            onClick={() => onChangeQuranPages(4)}
          >
            +4 pages
          </button>
        </div>
      </section>

      {/* Prayer-Anchored Schedule */}
      <section className="card">
        <div className="section-header">
          <div>
            <div className="section-title">Prayer-Anchored Flow</div>
            <div className="section-sub">
              {completedTasksCount}/{visibleTasks.length} tasks completed
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={onOpenAi}
              title="Ask Flow AI to plan your day"
            >
              <Sparkles size={14} /> AI Plan
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ padding: '7px 12px', fontSize: '0.78rem' }}
              onClick={() => setShowAddForm((prev) => !prev)}
            >
              {showAddForm ? <X size={14} /> : <Plus size={14} />}
              {showAddForm ? 'Close' : 'Add'}
            </button>
          </div>
        </div>

        {/* Add Task Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateTask}
            style={{
              background: 'rgba(2, 35, 26, 0.7)',
              border: '1px solid var(--df-accent-border)',
              borderRadius: 16,
              padding: 14,
              marginBottom: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <input
              type="text"
              className="input"
              placeholder="What do you want to accomplish?"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select
                className="select"
                value={newAnchor}
                onChange={(e) => setNewAnchor(e.target.value as PrayerAnchor)}
              >
                {ramadanMode && <option value="Suhoor">At Suhoor</option>}
                <option value="Fajr">After Fajr</option>
                <option value="Dhuhr">After Dhuhr</option>
                <option value="Asr">After Asr</option>
                <option value="Maghrib">After Maghrib</option>
                <option value="Isha">After Isha</option>
                {ramadanMode && <option value="Taraweeh">After Taraweeh</option>}
              </select>

              <select
                className="select"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
              >
                <option value="spiritual">Spiritual</option>
                <option value="study">Study</option>
                <option value="work">Work</option>
                <option value="personal">Personal</option>
              </select>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--df-text-muted)' }}>
                Duration: <strong style={{ color: 'var(--df-accent)' }}>{newDuration} min</strong>
              </label>
              <input
                type="range"
                min={10}
                max={90}
                step={5}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                style={{ flex: 1, accentColor: '#ddf43a' }}
              />
              <button type="submit" className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.8rem' }}>
                Save
              </button>
            </div>
          </form>
        )}

        {/* Anchor Filter Chips */}
        <div className="chip-row" style={{ marginBottom: 12 }}>
          {availableAnchors.map((anchor) => (
            <button
              key={anchor}
              type="button"
              className={`filter-chip ${selectedAnchor === anchor ? 'active' : ''}`}
              onClick={() => setSelectedAnchor(anchor)}
            >
              {anchor === 'All' ? 'All Blocks' : anchor}
            </button>
          ))}
        </div>

        {/* Task List */}
        {visibleTasks.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '22px 12px',
              color: 'var(--df-text-muted)',
              fontSize: '0.85rem',
            }}
          >
            No tasks anchored here yet. Tap <strong>+ Add</strong> or ask <strong>Flow AI</strong> to suggest a routine.
          </div>
        ) : (
          <div className="task-list">
            {visibleTasks.map((task) => (
              <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
                <button
                  type="button"
                  className={`task-check ${task.completed ? 'checked' : ''}`}
                  onClick={() => onToggleTask(task.id)}
                  aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                >
                  {task.completed && <Check size={14} strokeWidth={3} />}
                </button>

                <div className="task-body">
                  <div className="task-title">{task.title}</div>
                  <div className="task-meta">
                    <span className="badge">After {task.anchor}</span>
                    <span className={`badge badge-${task.category}`}>
                      {task.category.charAt(0).toUpperCase() + task.category.slice(1)}
                    </span>
                    <span className="badge">
                      <Clock size={10} /> {task.durationMins}m
                    </span>
                    {task.fromReflection && (
                      <span className="badge badge-spiritual">{task.fromReflection}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label="Delete task"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--df-text-dim)',
                    cursor: 'pointer',
                    padding: 4,
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};
