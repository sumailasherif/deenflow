import React, { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { CrescentIcon } from '../components/DeenflowIcons'
import { RamadanHabit } from '../types'

interface RamadanScreenProps {
  habits: RamadanHabit[]
  onToggleHabit: (id: string) => void
  pagesReadToday: number
  dailyPageGoal: number
  onLogPage: () => void
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':')
}

export const RamadanScreen: React.FC<RamadanScreenProps> = ({
  habits,
  onToggleHabit,
  pagesReadToday,
  dailyPageGoal,
  onLogPage,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(4 * 3600 + 32 * 60 + 10)

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [])

  const juzNumber = 12
  const totalJuz = 30
  const overallPct = Math.min(
    100,
    Math.round(((juzNumber - 1 + pagesReadToday / dailyPageGoal) / totalJuz) * 100)
  )
  const fastElapsedPct = Math.min(
    100,
    Math.max(12, Math.round(((13.65 * 3600 - secondsLeft) / (13.65 * 3600)) * 100))
  )
  const arcRadius = 31
  const arcCircumference = 2 * Math.PI * arcRadius
  const arcOffset = arcCircumference * (1 - fastElapsedPct / 100)
  const tonightDone = habits.filter((h) => h.done).length

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header">
          <div>
            <h1 className="screen-title">Ramadan mode</h1>
            <p className="screen-eyebrow" style={{ marginTop: 4, marginBottom: 0 }}>
              Night 12 of 30 · Blessed middle ten
            </p>
          </div>
          <div className="header-badge" style={{ color: 'var(--accent-lime)' }}>
            <CrescentIcon size={20} strokeWidth={1.85} filled />
          </div>
        </header>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-6">
            <section className="hero-lime-card" aria-label="Iftar countdown">
              <div className="ramadan-hero-flex">
                <div>
                  <p className="hero-kicker">Iftar in</p>
                  <div className="ramadan-countdown" style={{ marginBottom: 0 }}>
                    {formatCountdown(secondsLeft)}
                  </div>
                </div>
                <div className="ramadan-arc-wrap" aria-label={`Fast ${fastElapsedPct}% complete`}>
                  <svg width="78" height="78" viewBox="0 0 78 78">
                    <circle
                      cx="39"
                      cy="39"
                      r={arcRadius}
                      fill="none"
                      stroke="rgba(4, 35, 27, 0.16)"
                      strokeWidth="6"
                    />
                    <circle
                      cx="39"
                      cy="39"
                      r={arcRadius}
                      fill="none"
                      stroke="#04231B"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={arcCircumference}
                      strokeDashoffset={arcOffset}
                      transform="rotate(-90 39 39)"
                    />
                  </svg>
                  <span className="ramadan-arc-pct">{fastElapsedPct}%</span>
                </div>
              </div>

              <div className="suhoor-iftar-grid">
                <div className="time-inset-card">
                  <div className="time-inset-label">Suhoor ended</div>
                  <div className="time-inset-value">05:02</div>
                </div>
                <div className="time-inset-card">
                  <div className="time-inset-label">Iftar</div>
                  <div className="time-inset-value">18:41</div>
                </div>
              </div>
            </section>

            <section className="quran-progress-card mb-0" aria-label="Quran progress">
              <div className="section-row" style={{ marginBottom: 10 }}>
                <h2 className="section-title" style={{ fontSize: 17 }}>
                  Qur&apos;an khatm progress
                </h2>
                <span className="section-meta-lime">
                  Juz {juzNumber} of {totalJuz} · {overallPct}%
                </span>
              </div>

              <div className="progress-track" style={{ marginBottom: 14 }}>
                <div className="progress-fill" style={{ width: `${overallPct}%` }} />
              </div>

              <div className="quran-progress-footer">
                <span className="quran-goal-meta">
                  Today&apos;s goal: {dailyPageGoal} pages · {pagesReadToday} read
                </span>
                <button type="button" className="btn-mini-lime" onClick={onLogPage}>
                  +1 page
                </button>
              </div>
            </section>
          </div>

          <div className="col-12 col-lg-6">
            <section aria-label="Tonight">
              <div className="section-row">
                <h2 className="section-title">Tonight</h2>
                <span className="section-meta-lime">
                  {tonightDone} of {habits.length} done
                </span>
              </div>

              <div className="checklist">
                {habits.map((habit) => (
                  <button
                    key={habit.id}
                    type="button"
                    className="check-card"
                    onClick={() => onToggleHabit(habit.id)}
                    aria-pressed={habit.done}
                  >
                    <span className={`check-circle ${habit.done ? 'done' : ''}`}>
                      {habit.done && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className={`check-title ${habit.done ? 'done' : ''}`}>
                      {habit.title}
                    </span>
                    <span className="check-time">
                      {habit.done ? 'Done' : habit.timeLabel}
                    </span>
                  </button>
                ))}
              </div>

              <div className="hadith-reminder-box">
                <p className="hadith-reminder-kicker">Dua Before Iftar</p>
                <p className="hadith-reminder-copy">
                  “The thirst is gone, the veins are moistened, and the reward is confirmed, if Allah wills.”
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
