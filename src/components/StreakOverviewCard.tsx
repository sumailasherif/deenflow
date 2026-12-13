import React from 'react'
import { Share2 } from 'lucide-react'
import { HomeArchIcon, IslamicAgentIcon, QuranIcon } from './DeenflowIcons'
import { getLocalDateKey, getRecentLocalDateKeys } from '../lib/streak'

interface StreakOverviewCardProps {
  streakDays: number
  focusHoursWeek: number
  goalsDoneToday: number
  goalsTotalToday: number
  activityDates: string[]
  activityHistoryUnavailable: boolean
  onShareStreak: (summary: string) => void
}

export const StreakOverviewCard: React.FC<StreakOverviewCardProps> = ({
  streakDays,
  focusHoursWeek,
  goalsDoneToday,
  goalsTotalToday,
  activityDates,
  activityHistoryUnavailable,
  onShareStreak,
}) => {
  const activityDaySet = new Set(activityDates)
  const todayKey = getLocalDateKey()
  const weekDays = getRecentLocalDateKeys(7).map((dateKey) => {
    const [, month, day] = dateKey.split('-')
    const date = new Date(Number(dateKey.slice(0, 4)), Number(month) - 1, Number(day), 12)
    return {
      dateKey,
      active: activityDaySet.has(dateKey),
      isToday: dateKey === todayKey,
      dayOfWeek: new Intl.DateTimeFormat(undefined, { weekday: 'short' })
        .format(date)
        .slice(0, 1),
      dayNumber: day,
    }
  })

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
        {weekDays.map((day) => (
          <span key={day.dateKey} role="img"
            className={`quranly-day-circle ${day.isToday ? 'today' : day.active ? 'done' : 'open'}`}
            aria-label={`${day.dateKey}: ${day.active ? 'activity recorded' : 'no activity'}${day.isToday ? ', today' : ''}`}>
            {day.dayOfWeek}
          </span>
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

      {!activityHistoryUnavailable && activityDates.length === 0 && (
        <p className="mutaqi-streak-empty">
          No activity history yet. Complete a goal or log Qur&apos;an activity to start your streak.
        </p>
      )}
      {!activityHistoryUnavailable && activityDates.length > 0 && streakDays === 0 && (
        <p className="mutaqi-streak-empty">
          A missed day ended your streak. Record activity today to begin a new one.
        </p>
      )}
      {activityHistoryUnavailable && (
        <p className="mutaqi-streak-empty">
          Activity history is unavailable right now.
        </p>
      )}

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
