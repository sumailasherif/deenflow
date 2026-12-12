import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { FlowTask, PrayerAnchor, PrayerTime } from '../types';

interface ScheduleViewProps {
  prayers: PrayerTime[];
  tasks: FlowTask[];
  ramadanMode: boolean;
  onToggleTask: (id: string) => void;
}

const ORDER: PrayerAnchor[] = ['Suhoor', 'Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha', 'Taraweeh'];
const EXTRA_TIME: Record<string, string> = { Suhoor: '04:35', Taraweeh: '20:30' };

export const ScheduleView: React.FC<ScheduleViewProps> = ({ prayers, tasks, ramadanMode, onToggleTask }) => {
  const [weekShift, setWeekShift] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => (new Date().getDay() + 6) % 7);
  const start = useMemo(() => {
    const now = new Date();
    const day = now.getDay();
    now.setDate(now.getDate() - ((day + 6) % 7) + weekShift * 7);
    now.setHours(0, 0, 0, 0);
    return now;
  }, [weekShift]);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    return date;
  });
  const prayerAt = (anchor: PrayerAnchor) => prayers.find((prayer) => prayer.id === anchor)?.time ?? EXTRA_TIME[anchor] ?? '—';
  const dayTasks = tasks.filter((task) => (ramadanMode || !task.ramadanOnly));
  const anchors = (ramadanMode ? ORDER : ORDER.filter((a) => a !== 'Suhoor' && a !== 'Taraweeh'))
    .filter((anchor) => prayers.some((prayer) => prayer.id === anchor) || EXTRA_TIME[anchor]);
  const isToday = week[selectedDate]?.toDateString() === new Date().toDateString();

  return (
    <>
      <header className="screen-heading">
        <p>{week[selectedDate]?.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1>Today’s schedule</h1>
      </header>
      <section className="card">
        <div className="schedule-week-control">
        <button type="button" className="schedule-week-arrow" aria-label="Previous week" onClick={() => setWeekShift((s) => s - 1)}><ChevronLeft size={17} /></button>
        <div className="schedule-week" role="group" aria-label="Choose a day">
          {week.map((date, index) => (
            <button key={date.toISOString()} type="button" className={`schedule-day ${selectedDate === index ? 'selected' : ''}`}
              aria-pressed={selectedDate === index} onClick={() => setSelectedDate(index)}>
              <small>{date.toLocaleDateString(undefined, { weekday: 'short' })}</small>
              <strong>{date.getDate()}</strong>
            </button>
          ))}
        </div>
        <button type="button" className="schedule-week-arrow" aria-label="Next week" onClick={() => setWeekShift((s) => s + 1)}><ChevronRight size={17} /></button>
        </div>
      </section>
      {!isToday && <div className="notice-banner">This is a preview of your daily rhythm. Tasks and prayer times are shown from your current local plan.</div>}
      <section className="card">
        <div className="section-header">
          <div><div className="section-title">Prayer-anchored day</div><div className="section-sub">{dayTasks.length} planned moments</div></div>
          {isToday && <span className="badge badge-spiritual">Today</span>}
        </div>
        <div className="timeline">
          {anchors.map((anchor) => {
            const prayer = prayers.find((item) => item.id === anchor);
            const anchoredTasks = dayTasks.filter((task) => task.anchor === anchor);
            return (
              <div className="timeline-row" key={anchor}>
                <div className="timeline-time">{prayerAt(anchor)}</div>
                <div className="timeline-rail"><span className="timeline-dot" /></div>
                <div className="timeline-content">
                  <div className="timeline-prayer">{prayer?.label ?? anchor}{prayer?.arabic ? <span lang="ar" style={{ marginInlineStart: 7, fontWeight: 500 }}>{prayer.arabic}</span> : null}</div>
                  {anchoredTasks.length ? anchoredTasks.map((task) => (
                    <div className="timeline-task" key={task.id}>
                      <button type="button" className={`task-check ${task.completed ? 'checked' : ''}`} onClick={() => onToggleTask(task.id)}
                        aria-label={`${task.completed ? 'Mark incomplete' : 'Complete'} ${task.title}`}>
                        {task.completed && <Check size={13} strokeWidth={3} />}
                      </button>
                      <div className="task-body">
                        <div className="task-title">{task.title}</div>
                        <div className="task-meta"><span className={`badge badge-${task.category}`}>{task.category}</span><span className="badge"><Clock size={10} /> {task.durationMins} min</span></div>
                      </div>
                    </div>
                  )) : <div style={{ color: 'var(--df-text-dim)', fontSize: '.74rem', padding: '2px 0 12px' }}>A quiet space, kept open.</div>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
};
