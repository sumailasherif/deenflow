import React, { useState } from 'react'
import { Check, Plus, UserPlus } from 'lucide-react'
import { DeenflowMark } from '../components/DeenflowLogo'
import { CircleFriend, DailyGoal } from '../types'

interface HomeScreenProps {
  userName?: string
  goals: DailyGoal[]
  dailyPageGoal: number
  onChangeDailyPageGoal: (pages: number) => void
  circleFriends: CircleFriend[]
  onAddFriend: (name: string) => void
  onSendSalam: (name: string) => void
  onToggleGoal: (id: string) => void
  onAddGoal: (title: string) => void
  onOpenWelcome: () => void
}

type DayStatus = 'done' | 'missed' | 'today' | 'open'

const INITIAL_WEEK_STREAK: { label: string; day: string; status: DayStatus }[] = [
  { label: 'M', day: '7', status: 'done' },
  { label: 'T', day: '8', status: 'done' },
  { label: 'W', day: '9', status: 'missed' },
  { label: 'T', day: '10', status: 'done' },
  { label: 'F', day: '11', status: 'done' },
  { label: 'S', day: '12', status: 'today' },
  { label: 'S', day: '13', status: 'open' },
]

const FIVE_PRAYERS = [
  { name: 'Fajr', time: '05:10', state: 'done' as const },
  { name: 'Dhuhr', time: '12:30', state: 'done' as const },
  { name: 'Asr', time: '15:42', state: 'next' as const },
  { name: 'Maghrib', time: '18:14', state: 'upcoming' as const },
  { name: 'Isha', time: '19:40', state: 'upcoming' as const },
]

const PAGE_COMMITMENTS = [1, 2, 4, 10]

function formatHasanat(val: number): string {
  if (val >= 1000) {
    return `${(val / 1000).toFixed(1)}k`
  }
  return String(val)
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  userName,
  goals,
  dailyPageGoal,
  onChangeDailyPageGoal,
  circleFriends,
  onAddFriend,
  onSendSalam,
  onToggleGoal,
  onAddGoal,
  onOpenWelcome,
}) => {
  const [streakDays, setStreakDays] = useState(INITIAL_WEEK_STREAK)
  const [streakPaused, setStreakPaused] = useState(false)
  const [newGoal, setNewGoal] = useState('')
  const [newFriend, setNewFriend] = useState('')

  const doneCount = goals.filter((g) => g.done).length
  const totalCount = goals.length
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)
  const activeStreak = 11 + streakDays.filter((d) => d.status === 'done').length - 3

  const rankedCircle = [...circleFriends].sort((a, b) => b.hasanat - a.hasanat)
  const podiumOrder = [rankedCircle[1], rankedCircle[0], rankedCircle[2]].filter(
    (item): item is CircleFriend => Boolean(item)
  )

  const cycleDay = (index: number) => {
    setStreakDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== index) return d
        const next: DayStatus = d.status === 'done' ? 'missed' : 'done'
        return { ...d, status: next }
      })
    )
  }

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newGoal.trim()
    if (!trimmed) return
    onAddGoal(trimmed)
    setNewGoal('')
  }

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newFriend.trim()
    if (!trimmed) return
    onAddFriend(trimmed)
    setNewFriend('')
  }

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header">
          <div>
            <p className="screen-eyebrow">
              {userName ? `Assalamu alaikum, ${userName}` : 'Assalamu alaikum'}
            </p>
            <h1 className="screen-title">Your day, in flow</h1>
            <div className="community-pulse">
              <span className="community-pulse-dot" aria-hidden="true" />
              <span>1,248 Muslims reading &amp; reflecting now</span>
            </div>
          </div>

          <div className="home-header-actions">
            <span className={`streak-pill ${streakPaused ? 'paused' : ''}`}>
              {streakPaused ? 'Streak paused' : `${activeStreak} day streak`}
            </span>
            <button
              type="button"
              className="header-badge d-md-none"
              onClick={onOpenWelcome}
              title="View welcome screen"
              aria-label="Open welcome screen"
            >
              <DeenflowMark size={24} />
            </button>
          </div>
        </header>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-5">
            {/* Quranly + Pillars inspired 7-Day Streak Strip with Pause Rest Toggle */}
            <section className="streak-strip-card" aria-label="Weekly consistency">
              <div className="streak-strip-top">
                <span className="streak-strip-label">This week&apos;s rhythm</span>
                <button
                  type="button"
                  className={`streak-pause-btn ${streakPaused ? 'active' : ''}`}
                  onClick={() => setStreakPaused((p) => !p)}
                  title="Pause streak gracefully during rest or travel days"
                >
                  {streakPaused ? 'Resume streak' : 'Pause rest'}
                </button>
              </div>
              <div className="streak-days-grid">
                {streakDays.map((item, idx) => (
                  <div key={`${item.label}-${item.day}`} className="streak-day-col">
                    <span className="streak-day-lbl">{item.label}</span>
                    <button
                      type="button"
                      className={`streak-day-dot ${item.status}`}
                      onClick={() => cycleDay(idx)}
                      aria-label={`Day ${item.day}: ${item.status}`}
                    >
                      {item.status === 'done'
                        ? '✓'
                        : item.status === 'missed'
                          ? '–'
                          : item.day}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Pillars-inspired Hero Card with 5-Prayer Rhythm Rail */}
            <section className="hero-lime-card mb-0" aria-label="Next prayer">
              <p className="hero-kicker">Next prayer · in 1h 24m</p>
              <div className="next-prayer-row">
                <div>
                  <div className="next-prayer-name">Asr</div>
                </div>
                <div className="prayer-time-pill">3:42 PM</div>
              </div>

              <div className="five-prayer-rail" aria-label="Daily prayers">
                {FIVE_PRAYERS.map((p) => (
                  <div key={p.name} className={`five-prayer-item ${p.state}`}>
                    <span>{p.name}</span>
                    <small>{p.time}</small>
                  </div>
                ))}
              </div>
            </section>

            {/* Quranly-inspired Daily Commitment Selector */}
            <section className="commit-card" aria-label="Daily Quran commitment">
              <div className="section-row" style={{ marginBottom: 0 }}>
                <h2 className="section-title" style={{ fontSize: 15 }}>
                  Daily Qur&apos;an commitment
                </h2>
                <span className="section-meta-lime">
                  {dailyPageGoal} {dailyPageGoal === 1 ? 'page' : 'pages'}/day
                </span>
              </div>
              <div className="commit-grid" role="group" aria-label="Select daily pages">
                {PAGE_COMMITMENTS.map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={`commit-tile ${dailyPageGoal === num ? 'selected' : ''}`}
                    onClick={() => onChangeDailyPageGoal(num)}
                    aria-pressed={dailyPageGoal === num}
                  >
                    <strong>{num}</strong>
                    <span>{num === 1 ? 'page' : 'pages'}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <div className="col-12 col-lg-7">
            <section aria-label="Today's goals">
              <div className="section-row">
                <h2 className="section-title">Today&apos;s goals</h2>
                <span className="section-meta-lime">
                  {doneCount} of {totalCount} done
                </span>
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>

              <div className="checklist">
                {goals.map((goal) => (
                  <button
                    key={goal.id}
                    type="button"
                    className="check-card"
                    onClick={() => onToggleGoal(goal.id)}
                    aria-pressed={goal.done}
                  >
                    <span className={`check-circle ${goal.done ? 'done' : ''}`}>
                      {goal.done && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className={`goal-cat-dot ${goal.category}`} aria-hidden="true" />
                    <span className={`check-title ${goal.done ? 'done' : ''}`}>
                      {goal.title}
                    </span>
                    <span className="check-time">
                      {goal.done && goal.timeLabel === 'Done' ? 'Done' : goal.timeLabel}
                    </span>
                  </button>
                ))}
              </div>

              <form className="quick-add-row" onSubmit={handleQuickAdd}>
                <input
                  type="text"
                  className="quick-add-input"
                  placeholder="Add a small goal for today…"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  aria-label="Add a goal for today"
                />
                <button
                  type="submit"
                  className="quick-add-btn"
                  disabled={!newGoal.trim()}
                >
                  <Plus size={14} strokeWidth={2.6} />
                  <span>Add</span>
                </button>
              </form>

              <div className="hadith-reminder-box">
                <p className="hadith-reminder-kicker">Daily Reminder</p>
                <p className="hadith-reminder-copy">
                  “The most beloved deed to Allah is that which is regular and constant, even if it is small.” — Sahih al-Bukhari
                </p>
              </div>

              {/* Quranly-inspired Friends & Family Accountability Circle */}
              <section className="circle-card" aria-label="Friends and family circle">
                <div className="section-row" style={{ marginBottom: 4 }}>
                  <h2 className="section-title" style={{ fontSize: 16.5 }}>
                    Friends &amp; Family Circle
                  </h2>
                  <span className="section-meta-lime">Weekly Hasanat</span>
                </div>

                {podiumOrder.length === 3 && (
                  <div className="podium-grid">
                    {podiumOrder.map((person, i) => {
                      const rankLabel = i === 1 ? '1st' : i === 0 ? '2nd' : '3rd'
                      return (
                        <div
                          key={person.id}
                          className={`podium-slot ${i === 1 ? 'first' : ''}`}
                        >
                          <span className="podium-rank">{rankLabel}</span>
                          <div className="podium-avatar">{person.initials}</div>
                          <span className="podium-name">
                            {person.isYou ? 'You' : person.name}
                          </span>
                          <span className="podium-hasanat">
                            {formatHasanat(person.hasanat)} hasanat
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className="circle-list">
                  {rankedCircle.map((person, index) => (
                    <div
                      key={person.id}
                      className={`circle-row ${person.isYou ? 'is-you' : ''}`}
                    >
                      <span className="circle-rank-num">{index + 1}</span>
                      <div className="circle-row-info">
                        <div className="circle-row-name">
                          {person.isYou ? `${userName || 'You'} (You)` : person.name}
                        </div>
                        <div className="circle-row-sub">
                          {person.streakDays}d streak · {person.versesToday} verses today
                        </div>
                      </div>
                      <span className="circle-row-score">
                        {formatHasanat(person.hasanat)}
                      </span>
                      {!person.isYou && (
                        <button
                          type="button"
                          className="circle-nudge-btn"
                          onClick={() => onSendSalam(person.name)}
                        >
                          Salam
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <form className="quick-add-row" onSubmit={handleAddFriendSubmit}>
                  <input
                    type="text"
                    className="quick-add-input"
                    placeholder="Invite a friend or family member…"
                    value={newFriend}
                    onChange={(e) => setNewFriend(e.target.value)}
                    aria-label="Add friend to accountability circle"
                  />
                  <button
                    type="submit"
                    className="quick-add-btn"
                    disabled={!newFriend.trim()}
                  >
                    <UserPlus size={14} strokeWidth={2.3} />
                    <span>Invite</span>
                  </button>
                </form>
              </section>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
