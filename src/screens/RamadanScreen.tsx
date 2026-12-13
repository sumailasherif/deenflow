import React, { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { CrescentIcon } from '../components/DeenflowIcons'
import { RamadanHabit } from '../types'

interface RamadanScreenProps {
  habits: RamadanHabit[]
  onToggleHabit: (id: string) => void
  pagesReadToday: number
  dailyPageGoal: number
  khatmPagesRead: number
  onLogPage: () => void
  onOpenQuran: () => void
}

const RAMADAN_START_DATE = new Date(2027, 1, 8)
const KHATM_TOTAL_PAGES = 604

export const RamadanScreen: React.FC<RamadanScreenProps> = ({
  habits,
  onToggleHabit,
  pagesReadToday,
  dailyPageGoal,
  khatmPagesRead,
  onLogPage,
  onOpenQuran,
}) => {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const ramadanStartUtc = Date.UTC(2027, 1, 8)
  const daysUntilRamadan = Math.max(
    0,
    Math.ceil((ramadanStartUtc - todayUtc) / (24 * 60 * 60 * 1000))
  )
  const ramadanStartLabel = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(RAMADAN_START_DATE)
  const overallPct = Math.min(100, Math.round((khatmPagesRead / KHATM_TOTAL_PAGES) * 100))
  const checklist = [
    {
      id: 'ram-quran',
      title: 'Read today’s Qur’an goal',
      timeLabel: `${pagesReadToday}/${dailyPageGoal} pages`,
      done: pagesReadToday >= dailyPageGoal,
    },
    ...habits,
  ]
  const checklistDone = checklist.filter((habit) => habit.done).length

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header">
          <div>
            <h1 className="screen-title">Ramadan mode</h1>
            <p className="screen-eyebrow" style={{ marginTop: 4, marginBottom: 0 }}>
              Get ready for the month ahead
            </p>
          </div>
          <div className="header-badge" style={{ color: 'var(--accent-lime)' }}>
            <CrescentIcon size={20} strokeWidth={1.85} filled />
          </div>
        </header>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-6">
            <section className="hero-lime-card" aria-label="Ramadan start countdown">
              <p className="hero-kicker">Estimated Ramadan start · {ramadanStartLabel}</p>
              <div className="ramadan-countdown" aria-live="polite">
                {daysUntilRamadan} <span>{daysUntilRamadan === 1 ? 'day' : 'days'}</span>
              </div>
              <p className="ramadan-countdown-note">
                {daysUntilRamadan === 0
                  ? 'Ramadan is expected to begin today.'
                  : 'until Ramadan begins · date may shift with moon sighting'}
              </p>
            </section>

            <section className="quran-progress-card mb-0" aria-label="Quran progress">
              <div className="section-row" style={{ marginBottom: 10 }}>
                <h2 className="section-title" style={{ fontSize: 17 }}>
                  Qur&apos;an khatm progress
                </h2>
                <span className="section-meta-lime">
                  {Math.min(khatmPagesRead, KHATM_TOTAL_PAGES)} / {KHATM_TOTAL_PAGES} pages · {overallPct}%
                </span>
              </div>

              <div className="progress-track" style={{ marginBottom: 14 }}>
                <div className="progress-fill" style={{ width: `${overallPct}%` }} />
              </div>

              <div className="quran-progress-footer">
                <span className="quran-goal-meta">
                  Today&apos;s goal: {dailyPageGoal} pages · {pagesReadToday} read
                </span>
                <div className="quran-progress-actions">
                  <button type="button" className="btn-mini-lime" onClick={onLogPage}>
                    +1 page
                  </button>
                  <button type="button" className="btn-mini-lime" onClick={onOpenQuran}>
                    Open Qur&apos;an
                  </button>
                </div>
              </div>
            </section>
          </div>

          <div className="col-12 col-lg-6">
            <section aria-label="Tonight">
              <div className="section-row">
                <h2 className="section-title">Daily checklist</h2>
                <span className="section-meta-lime">
                  {checklistDone} of {checklist.length} done
                </span>
              </div>

              <div className="checklist">
                {checklist.map((habit) => (
                  <button
                    key={habit.id}
                    type="button"
                    className="check-card"
                    onClick={() =>
                      habit.id === 'ram-quran' ? onOpenQuran() : onToggleHabit(habit.id)
                    }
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
