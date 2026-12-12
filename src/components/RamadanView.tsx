import React, { useEffect, useState } from 'react';
import { BookOpenCheck, Check, ChevronDown, Moon, MoonStar, Sparkles } from 'lucide-react';
import { RamadanHabit } from '../types';

interface RamadanViewProps {
  ramadanMode: boolean;
  onToggleRamadanMode: () => void;
  completedJuz: number[];
  onToggleJuz: (juz: number) => void;
  ramadanHabits: RamadanHabit[];
  onToggleHabit: (id: string) => void;
  quranPagesRead: number;
  quranGoalPages: number;
}

const TONIGHT_TIMES: Record<string, string> = {
  'rh-1': '05:15',
  'rh-2': '4 pages',
  'rh-3': '18:00',
  'rh-4': '20:30',
  'rh-5': 'Done',
};

export const RamadanView: React.FC<RamadanViewProps> = ({
  ramadanMode, onToggleRamadanMode, completedJuz, onToggleJuz, ramadanHabits, onToggleHabit,
  quranPagesRead, quranGoalPages,
}) => {
  const [showJuz, setShowJuz] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const khatamPercent = Math.min(100, Math.round(completedJuz.length / 30 * 100));
  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const nowMinutes = clock.getHours() * 60 + clock.getMinutes();
  const targetMinutes = 18 * 60 + 20;
  const minutesUntilIftar = targetMinutes > nowMinutes ? targetMinutes - nowMinutes : targetMinutes + 24 * 60 - nowMinutes;
  const secondsUntilIftar = Math.max(0, minutesUntilIftar * 60 - clock.getSeconds());
  const countdown = `${String(Math.floor(secondsUntilIftar / 3600)).padStart(2, '0')}:${String(Math.floor(secondsUntilIftar % 3600 / 60)).padStart(2, '0')}:${String(secondsUntilIftar % 60).padStart(2, '0')}`;
  const pagesPercent = Math.min(100, Math.round(quranPagesRead / Math.max(1, quranGoalPages) * 100));

  return (
    <>
      <header className="ramadan-heading">
        <div>
          <h1>Ramadan mode</h1>
          <p>Day 12 of 30 · sample data</p>
        </div>
        <button type="button" className={`ramadan-mode-toggle ${ramadanMode ? 'enabled' : ''}`} aria-label={ramadanMode ? 'Disable Ramadan mode' : 'Enable Ramadan mode'}
          aria-pressed={ramadanMode} onClick={onToggleRamadanMode}>
          {ramadanMode ? <Moon size={19} /> : <MoonStar size={19} />}
        </button>
      </header>

      <section className="iftar-card" aria-label={`Iftar in ${countdown}`}>
        <div className="iftar-eyebrow">Iftar in</div>
        <div className="iftar-countdown" aria-live="off">{countdown}</div>
        <div className="iftar-times">
          <div><span>Suhoor ended</span><strong>05:05</strong></div>
          <div><span>Iftar</span><strong>18:20</strong></div>
        </div>
      </section>

      <section className="ramadan-quran-card">
        <div className="ramadan-quran-top">
          <h2>Quran progress</h2>
          <strong>Juz {completedJuz.length} of 30</strong>
        </div>
        <div className="home-progress"><span style={{ width: `${khatamPercent}%` }} /></div>
        <p>Today’s goal: {quranGoalPages} pages · {quranPagesRead} read <span>{pagesPercent}%</span></p>
      </section>

      <section className="ramadan-tonight">
        <div className="ramadan-section-title"><h2>Tonight</h2><Sparkles size={17} /></div>
        <div className="tonight-list">
          {ramadanHabits.map((habit) => (
            <div key={habit.id} className={`tonight-item ${habit.completed ? 'is-done' : ''}`}>
              <button type="button" className={`goal-check ${habit.completed ? 'checked' : ''}`} onClick={() => onToggleHabit(habit.id)}
                aria-label={`${habit.completed ? 'Mark incomplete' : 'Complete'} ${habit.title}`} aria-pressed={habit.completed}>
                {habit.completed && <Check size={14} strokeWidth={3} />}
              </button>
              <div className="tonight-copy"><strong>{habit.title}</strong><small>{habit.subtitle}</small></div>
              <span className="tonight-time">{habit.completed ? 'Done' : TONIGHT_TIMES[habit.id] ?? ''}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="ramadan-juz-card">
        <button type="button" className="juz-summary" onClick={() => setShowJuz((value) => !value)} aria-expanded={showJuz}>
          <span className="juz-summary-icon"><BookOpenCheck size={17} /></span>
          <span className="juz-summary-copy"><strong>30-Juz khatam tracker</strong><small>{completedJuz.length} of 30 completed</small></span>
          <ChevronDown size={17} className={showJuz ? 'rotated' : ''} />
        </button>
        {showJuz && (
          <div className="juz-expanded">
            <div className="home-progress"><span style={{ width: `${khatamPercent}%` }} /></div>
            <div className="juz-grid" role="group" aria-label="30 Juz completion grid">
              {Array.from({ length: 30 }, (_, index) => index + 1).map((juz) => {
                const done = completedJuz.includes(juz);
                return <button key={juz} type="button" className={`juz-cell ${done ? 'done' : ''}`} onClick={() => onToggleJuz(juz)} aria-pressed={done} aria-label={`Juz ${juz}${done ? ', completed' : ''}`}>{juz}</button>;
              })}
            </div>
          </div>
        )}
      </section>
    </>
  );
};
