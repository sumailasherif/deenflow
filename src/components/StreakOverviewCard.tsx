import React, { useState } from 'react'
import { Share2 } from 'lucide-react'
import { HomeArchIcon, IslamicAgentIcon, QuranIcon } from './DeenflowIcons'

type DayStatus = 'done' | 'missed' | 'today' | 'open'

interface StreakOverviewCardProps {
  streakDays: number
  focusHoursWeek: number
  goalsDoneToday: number
  goalsTotalToday: number
  onShareStreak: (summary: string) => void
}

const INITIAL_WEEK: { dow: string; status: DayStatus }[] = [
  { dow: 'M', status: 'done' },
  { dow: 'T', status: 'done' },
  { dow: 'W', status: 'missed' },
  { dow: 'T', status: 'done' },
  { dow: 'F', status: 'done' },
  { dow: 'S', status: 'today' },
  { dow: 'S', status: 'open' },
]

export const StreakOverviewCard: React.FC<StreakOverviewCardProps> = ({
  streakDays,
  focusHoursWeek,
  goalsDoneToday,
  goalsTotalToday,
  onShareStreak,
}) => {
  const [weekDays, setWeekDays] = useState(INITIAL_WEEK)

  const toggleDay = (index: number) => {
    setWeekDays((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item
        const next: DayStatus =
          item.status === 'done'
            ? 'missed'
            : item.status === 'missed'
              ? 'today'
              : 'done'
        return { ...item, status: next }
      })
    )
  }

  const handleShare = () => {
    const summary = `DeenFlow Streak: ${streakDays} days · 124 prayers · 22 surahs · ${focusHoursWeek.toFixed(1)}h focus this week`
    onShareStreak(summary)
  }

  return (
    <section className="mutaqi-streak-card" aria-label="Streak">
      {/* Header with Quranly-style Streak Badge */}
      <div className="mutaqi-top-row">
        <span className="mutaqi-overview-title">Streak</span>
        <span className="quranly-streak-badge" aria-label={`${streakDays} day streak`}>
          <span className="quranly-streak-badge-icon" aria-hidden="true">
            <IslamicAgentIcon size={13} strokeWidth={2} />
          </span>
          <span>{streakDays}</span>
        </span>
      </div>

      {/* Quranly-style 7-Day Circular Streak Pill (M T W T F S S) */}
      <div className="quranly-week-pill" role="group" aria-label="Weekly streak">
        {weekDays.map((day, idx) => (
          <button
            key={`${day.dow}-${idx}`}
            type="button"
            className={`quranly-day-circle ${day.status}`}
            onClick={() => toggleDay(idx)}
            aria-label={`${day.dow}: ${day.status}`}
            title="Tap to update day"
          >
            {day.dow}
          </button>
        ))}
      </div>

      {/* Centerpiece: Prayers · Giant Days Streak · Surahs */}
      <div className="mutaqi-hero-row" style={{ marginTop: 16 }}>
        <div className="mutaqi-side-stat">
          <span className="mutaqi-side-icon">
            <HomeArchIcon size={20} strokeWidth={1.85} />
          </span>
          <strong className="mutaqi-side-val">124</strong>
          <span className="mutaqi-side-lbl">Prayers</span>
        </div>

        <div className="mutaqi-center-streak">
          <div className="mutaqi-big-num">{streakDays}</div>
          <div className="mutaqi-big-lbl">Days Streak</div>
        </div>

        <div className="mutaqi-side-stat">
          <span className="mutaqi-side-icon">
            <QuranIcon size={20} strokeWidth={1.85} />
          </span>
          <strong className="mutaqi-side-val">22</strong>
          <span className="mutaqi-side-lbl">Surahs read</span>
        </div>
      </div>

      {/* Unified 4-Tile Breakdown (Prayers + Focus & Goals together) */}
      <div className="mutaqi-breakdown-grid">
        <div className="mutaqi-stat-mini">
          <strong style={{ color: '#FFFFFF' }}>124</strong>
          <span>Total prayed</span>
        </div>
        <div className="mutaqi-stat-mini">
          <strong style={{ color: 'var(--accent-mint)' }}>113</strong>
          <span>On time</span>
        </div>
        <div className="mutaqi-stat-mini">
          <strong style={{ color: 'var(--accent-lime)' }}>
            {goalsDoneToday}/{goalsTotalToday}
          </strong>
          <span>Goals today</span>
        </div>
        <div className="mutaqi-stat-mini">
          <strong style={{ color: 'var(--cat-work)' }}>
            {focusHoursWeek.toFixed(1)}h
          </strong>
          <span>Focus week</span>
        </div>
      </div>

      {/* Share My Streak CTA */}
      <button type="button" className="mutaqi-share-btn" onClick={handleShare}>
        <Share2 size={15} strokeWidth={2.3} />
        <span>Share my streak</span>
      </button>
    </section>
  )
}
