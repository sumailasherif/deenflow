import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Clock, Flame, Plus, Sparkles, Trash2, X } from 'lucide-react';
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

function getNextPrayer(prayers: PrayerTime[]) {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const next = prayers.find((prayer) => {
    const [hour, minute] = prayer.time.split(':').map(Number);
    return hour * 60 + minute > currentMinutes;
  });
  const prayer = next ?? prayers[0];
  const [hour, minute] = prayer.time.split(':').map(Number);
  const target = hour * 60 + minute + (next ? 0 : 24 * 60);
  const delta = target - currentMinutes;
  return {
    prayer,
    countdown: `in ${Math.floor(delta / 60)}h ${String(delta % 60).padStart(2, '0')}m`,
    time: new Date(2000, 0, 1, hour, minute).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }),
  };
}

export const TodayView: React.FC<TodayViewProps> = ({
  prayers, completedPrayers, onTogglePrayer, tasks, onToggleTask, onAddTask, onDeleteTask,
  quranPagesRead, quranGoalPages, onChangeQuranPages, onChangeQuranGoal, ramadanMode, streakDays, onOpenAi,
}) => {
  const [clock, setClock] = useState(() => new Date());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAnchor, setNewAnchor] = useState<PrayerAnchor>('Fajr');
  const [newCategory, setNewCategory] = useState<TaskCategory>('study');
  const [newDuration, setNewDuration] = useState(30);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const nextPrayer = useMemo(() => getNextPrayer(prayers), [prayers, clock]);
  const visibleTasks = tasks.filter((task) => ramadanMode || !task.ramadanOnly);
  const completedCount = visibleTasks.filter((task) => task.completed).length;
  const progress = visibleTasks.length ? Math.round(completedCount / visibleTasks.length * 100) : 0;
  const quranProgress = Math.min(100, Math.round(quranPagesRead / Math.max(1, quranGoalPages) * 100));
  const dateLabel = clock.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const submitTask = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTitle.trim()) return;
    onAddTask({ title: newTitle.trim(), anchor: newAnchor, category: newCategory, durationMins: newDuration });
    setNewTitle('');
    setShowAddForm(false);
  };

  return (
    <>
      <div className="home-topline">
        <div>
          <p className="home-greeting">Assalamu alaikum</p>
          <h1>Your day, in flow</h1>
          <p className="home-date">{dateLabel}</p>
        </div>
        <div className="home-streak" aria-label={`${streakDays} day consistency streak`}><Flame size={14} /> {streakDays}</div>
      </div>

      <section className="next-prayer-panel" aria-label="Next prayer">
        <div className="next-prayer-label">Next prayer</div>
        <div className="next-prayer-main">
          <div>
            <h2>{nextPrayer.prayer.label}</h2>
            <p>{nextPrayer.countdown}</p>
          </div>
          <time>{nextPrayer.time}</time>
        </div>
      </section>

      <section className="home-goals-section" aria-labelledby="today-goals-heading">
        <div className="goals-heading-row">
          <h2 id="today-goals-heading">Today’s goals</h2>
          <span>{completedCount} of {visibleTasks.length} done</span>
        </div>
        <div className="home-progress" role="progressbar" aria-label="Today's goals progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="home-goal-list">
          {visibleTasks.length ? visibleTasks.map((task) => (
            <div className={`home-goal ${task.completed ? 'is-done' : ''}`} key={task.id}>
              <button type="button" className={`goal-check ${task.completed ? 'checked' : ''}`}
                aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} ${task.title}`} onClick={() => onToggleTask(task.id)}>
                {task.completed && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="goal-copy">
                <div className="goal-title">{task.title}</div>
                <div className="goal-subtitle">{task.completed ? 'Done' : `${task.anchor} · ${task.durationMins} min`}</div>
              </div>
              <button type="button" className="goal-delete" onClick={() => onDeleteTask(task.id)} aria-label={`Delete ${task.title}`}><Trash2 size={14} /></button>
            </div>
          )) : (
            <div className="home-empty">A clear day. Add one small intention when you’re ready.</div>
          )}
        </div>
        <div className="home-goal-actions">
          <button type="button" className="text-action" onClick={() => setShowAddForm((value) => !value)}>
            {showAddForm ? <X size={15} /> : <Plus size={15} />} {showAddForm ? 'Close' : 'Add a goal'}
          </button>
          <button type="button" className="text-action" onClick={onOpenAi}><Sparkles size={15} /> Plan with AI</button>
        </div>
        {showAddForm && (
          <form className="home-add-form" onSubmit={submitTask}>
            <label className="sr-only" htmlFor="goal-title">Goal title</label>
            <input id="goal-title" className="input" placeholder="What matters today?" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} required />
            <div className="home-add-grid">
              <label>After
                <select className="select" value={newAnchor} onChange={(event) => setNewAnchor(event.target.value as PrayerAnchor)}>
                  {(['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as PrayerAnchor[]).map((anchor) => <option value={anchor} key={anchor}>{anchor}</option>)}
                </select>
              </label>
              <label>Type
                <select className="select" value={newCategory} onChange={(event) => setNewCategory(event.target.value as TaskCategory)}>
                  {(['spiritual', 'study', 'work', 'personal'] as TaskCategory[]).map((category) => <option value={category} key={category}>{category}</option>)}
                </select>
              </label>
            </div>
            <label className="home-duration">Duration <strong>{newDuration} min</strong>
              <input type="range" min={10} max={90} step={5} value={newDuration} onChange={(event) => setNewDuration(Number(event.target.value))} />
            </label>
            <button type="submit" className="btn-primary">Save goal</button>
          </form>
        )}
      </section>

      <section className="home-support-card">
        <div className="home-support-heading">
          <div className="home-support-icon"><Clock size={16} /></div>
          <div><h2>Salah, through the day</h2><p>Tap to mark a prayer</p></div>
        </div>
        <div className="home-prayer-strip" role="group" aria-label="Prayer check-in">
          {prayers.map((prayer) => (
            <button type="button" key={prayer.id} className={`home-prayer ${completedPrayers[prayer.id] ? 'done' : ''}`}
              onClick={() => onTogglePrayer(prayer.id)} aria-pressed={Boolean(completedPrayers[prayer.id])} aria-label={`${prayer.label} ${completedPrayers[prayer.id] ? 'completed' : 'not completed'}`}>
              <span>{prayer.label.slice(0, 2)}</span>
              {completedPrayers[prayer.id] && <Check size={11} />}
            </button>
          ))}
        </div>
      </section>

      <section className="home-support-card quran-progress-card">
        <div className="home-support-heading">
          <div className="home-support-icon"><BookOpen size={16} /></div>
          <div className="quran-heading-copy"><h2>Quran goal</h2><p>{quranPagesRead} of {quranGoalPages} pages · {quranProgress}%</p></div>
          <label className="sr-only" htmlFor="quran-goal">Daily Quran goal</label>
          <select id="quran-goal" className="select quran-goal-select" value={quranGoalPages} onChange={(event) => onChangeQuranGoal(Number(event.target.value))}>
            <option value={2}>2 pages</option><option value={4}>4 pages</option><option value={10}>10 pages</option><option value={20}>20 pages</option>
          </select>
        </div>
        <div className="home-progress quran-progress"><span style={{ width: `${quranProgress}%` }} /></div>
        <div className="quran-controls">
          <button className="btn-secondary" type="button" onClick={() => onChangeQuranPages(-1)} disabled={quranPagesRead <= 0}>−1 page</button>
          <button className="btn-secondary" type="button" onClick={() => onChangeQuranPages(1)}>+1 page</button>
          <button className="btn-primary" type="button" onClick={() => onChangeQuranPages(4)}>+4 pages</button>
        </div>
      </section>
    </>
  );
};
