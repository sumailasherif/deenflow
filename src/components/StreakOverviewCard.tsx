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

/** 5-segment circular ring for daily flow consistency */
const SegmentedDayRing: React.FC<{
  filledSegments: number
  isToday: boolean
  label: string
}> = ({ filledSegments, isToday, label }) => {
  const size = 38
  const r = 15.5
  const cx = size / 2
  const cy = size / 2
  const total = 5
  const circumference = 2 * Math.PI * r
  const gap = 3.2
  const segLen = (circumference - gap * total) / total
  const activeColor = isToday ? '#DAF037' : '#60DEB8'

  return (
    <div className={`mutaqi-ring-wrap ${isToday ? 'today' : ''}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        {Array.from({ length: total }).map((_, idx) => {
          const isFilled = idx < filledSegments
          const rotation = -90 + (360 / total) * idx
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={isFilled ? activeColor : 'rgba(255, 255, 255, 0.11)'}
              strokeWidth={isToday ? 2.6 : 2.1}
              strokeLinecap="round"
              strokeDasharray={`${segLen} ${circumference - segLen}`}
              transform={`rotate(${rotation} ${cx} ${cy})`}
            />
          )
        })}
      </svg>
      <span className="mutaqi-ring-num">{label}</span>
    </div>
  )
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
  const recentDays = getRecentLocalDateKeys(28).map((dateKey) => ({
    dateKey,
    active: activityDaySet.has(dateKey),
  }))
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
      {/* Unified Header */}
      <div className="mutaqi-top-row">
        <span className="mutaqi-overview-title">Streak</span>
        <span style={{ color: 'var(--accent-mint)', opacity: 0.8 }} aria-hidden="true">
          <IslamicAgentIcon size={17} strokeWidth={1.75} />
        </span>
      </div>

      {/* Centerpiece: Prayers · Giant Days Streak · Surahs */}
      <div className="mutaqi-hero-row">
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

      {/* Recent activity history */}
      <div className="mutaqi-matrix-box">
        <div className="mutaqi-matrix-body">
          {[0, 1, 2, 3].map((week) => (
            <div key={week} className="mutaqi-matrix-row">
              <div className="mutaqi-matrix-cells">
                {recentDays.slice(week * 7, week * 7 + 7).map(({ dateKey, active }) => (
                  <span
                    key={dateKey}
                    className={`mutaqi-cell ${active ? 'filled' : ''}`}
                    title={`${dateKey}: ${active ? 'activity recorded' : 'no activity'}`}
                  />
                ))}
              </div>
            </div>
          ))}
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

      {/* "This week" Segmented Circular Rings */}
      <div className="mutaqi-week-section">
        <div className="mutaqi-week-title">Last 7 days</div>
        <div className="mutaqi-week-rings">
          {weekDays.map((day) => (
            <div
              key={day.dateKey}
              className="mutaqi-week-col"
              role="img"
              aria-label={`${day.dateKey}: ${day.active ? 'activity recorded' : 'no activity'}${day.isToday ? ', today' : ''}`}
            >
              <SegmentedDayRing
                filledSegments={day.active ? 5 : 0}
                isToday={day.isToday}
                label={day.dayNumber}
              />
              <span className={`mutaqi-week-dow ${day.isToday ? 'today' : ''}`}>
                {day.dayOfWeek}
              </span>
            </div>
          ))}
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
