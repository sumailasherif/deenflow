import React from 'react';
import { BookOpenCheck, Check, MoonStar, Sparkles, Sun, Sunset } from 'lucide-react';
import { RamadanHabit } from '../types';

interface RamadanViewProps {
  ramadanMode: boolean;
  onToggleRamadanMode: () => void;
  completedJuz: number[];
  onToggleJuz: (juz: number) => void;
  ramadanHabits: RamadanHabit[];
  onToggleHabit: (id: string) => void;
}

export const RamadanView: React.FC<RamadanViewProps> = ({
  ramadanMode,
  onToggleRamadanMode,
  completedJuz,
  onToggleJuz,
  ramadanHabits,
  onToggleHabit,
}) => {
  const khatamPercent = Math.round((completedJuz.length / 30) * 100);
  const habitsDone = ramadanHabits.filter((h) => h.completed).length;

  return (
    <>
      {/* Ramadan Hero & Mode Switch */}
      <section className="card-hero">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.74rem',
                fontWeight: 700,
                color: 'var(--df-gold)',
                marginBottom: 6,
              }}
            >
              <MoonStar size={14} /> Dedicated Ramadan Mode
            </div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.25 }}>
              Organise worship, Quran & studies in harmony
            </h1>
          </div>
        </div>

        <p style={{ fontSize: '0.82rem', color: 'var(--df-text-muted)', marginTop: 8, lineHeight: 1.45 }}>
          Activating Ramadan Mode unlocks Suhoor & Taraweeh blocks on your Today schedule and tunes Flow AI to your fasting energy rhythm.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
          <div
            style={{
              padding: '12px 13px',
              borderRadius: 14,
              background: 'rgba(2, 35, 26, 0.65)',
              border: '1px solid var(--df-border)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: 'var(--df-text-muted)' }}>
              <Sun size={13} color="#DDF43A" /> Suhoor Ends
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 4, color: 'var(--df-accent)' }}>
              05:05
            </div>
          </div>

          <div
            style={{
              padding: '12px 13px',
              borderRadius: 14,
              background: 'rgba(2, 35, 26, 0.65)',
              border: '1px solid rgba(245, 196, 81, 0.3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', color: 'var(--df-text-muted)' }}>
              <Sunset size={13} color="#F5C451" /> Iftar (Maghrib)
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: 4, color: 'var(--df-gold)' }}>
              18:20
            </div>
          </div>
        </div>

        <button
          type="button"
          className={ramadanMode ? 'btn-secondary' : 'btn-primary'}
          style={{ width: '100%', marginTop: 14 }}
          onClick={onToggleRamadanMode}
        >
          <Sparkles size={15} />
          {ramadanMode ? 'Ramadan Mode is ON (Tap to Disable)' : 'Enable Ramadan Mode Across App'}
        </button>
      </section>

      {/* 30-Juz Quran Khatam Tracker */}
      <section className="card">
        <div className="section-header">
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
              <BookOpenCheck size={17} />
            </div>
            <div>
              <div className="section-title">30-Juz Khatam Tracker</div>
              <div className="section-sub">
                {completedJuz.length}/30 Juz completed ({khatamPercent}%)
              </div>
            </div>
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 14 }}>
          <div className="progress-fill" style={{ width: `${khatamPercent}%` }} />
        </div>

        <div className="juz-grid" role="group" aria-label="30 Juz completion grid">
          {Array.from({ length: 30 }, (_, idx) => idx + 1).map((juz) => {
            const done = completedJuz.includes(juz);
            return (
              <button
                key={juz}
                type="button"
                className={`juz-cell ${done ? 'done' : ''}`}
                onClick={() => onToggleJuz(juz)}
                aria-pressed={done}
                title={`Juz ${juz}`}
              >
                {juz}
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Ramadan Worship & Energy Checklist */}
      <section className="card">
        <div className="section-header">
          <div>
            <div className="section-title">Daily Ramadan Ibadah</div>
            <div className="section-sub">
              {habitsDone}/{ramadanHabits.length} completed today
            </div>
          </div>
        </div>

        <div className="task-list">
          {ramadanHabits.map((habit) => (
            <div key={habit.id} className={`task-item ${habit.completed ? 'completed' : ''}`}>
              <button
                type="button"
                className={`task-check ${habit.completed ? 'checked' : ''}`}
                onClick={() => onToggleHabit(habit.id)}
                aria-label={`Toggle ${habit.title}`}
              >
                {habit.completed && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="task-body">
                <div className="task-title">{habit.title}</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--df-text-muted)', marginTop: 3 }}>
                  {habit.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
};
