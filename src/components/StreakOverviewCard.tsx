import React, { useState } from 'react'
import { Share2, ShieldCheck } from 'lucide-react'
import { HomeArchIcon, IslamicAgentIcon, QuranIcon } from './DeenflowIcons'

type DayStatus = 'done' | 'missed' | 'today' | 'open'

interface StreakOverviewCardProps {
  streakDays: number
  focusHoursWeek: number
  goalsDoneToday: number
  goalsTotalToday: number
  onShareStreak: (summary: string) => void
}

const WEEK_RINGS: { dow: string; num: string; segments: number; status: DayStatus }[] = [
  { dow: 'S', num: '07', segments: 5, status: 'done' },
  { dow: 'M', num: '08', segments: 5, status: 'done' },
  { dow: 'T', num: '09', segments: 3, status: 'missed' },
  { dow: 'W', num: '10', segments: 5, status: 'done' },
  { dow: 'T', num: '11', segments: 5, status: 'done' },
  { dow: 'F', num: '12', segments: 4, status: 'today' },
  { dow: 'S', num: '13', segments: 0, status: 'open' },
]

const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec']
const ROW_LABELS = ['Mon', '', 'Wed', '', 'Sun']

const STREAK_MATRIX: number[][] = [
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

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
  onShareStreak,
}) => {
  const [graceLeft, setGraceLeft] = useState<number>(2)
  const [graceUsedToday, setGraceUsedToday] = useState<boolean>(false)
  const [weekRings, setWeekRings] = useState(WEEK_RINGS)

  const handleTapRing = (index: number) => {
    setWeekRings((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item
        const nextSeg = item.segments >= 5 ? 0 : item.segments + 1
        return { ...item, segments: nextSeg }
      })
    )
  }

  const handleUseGrace = () => {
    if (graceUsedToday) {
      setGraceUsedToday(false)
      setGraceLeft((g) => Math.min(2, g + 1))
      return
    }
    if (graceLeft > 0) {
      setGraceUsedToday(true)
      setGraceLeft((g) => Math.max(0, g - 1))
    }
  }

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

      {/* Multi-Month Consistency Matrix */}
      <div className="mutaqi-matrix-box">
        <div className="mutaqi-month-labels">
          <span />
          {MONTHS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="mutaqi-matrix-body">
          {STREAK_MATRIX.map((row, rIdx) => (
            <div key={rIdx} className="mutaqi-matrix-row">
              <span className="mutaqi-row-lbl">{ROW_LABELS[rIdx]}</span>
              <div className="mutaqi-matrix-cells">
                {row.map((val, cIdx) => (
                  <span
                    key={cIdx}
                    className={`mutaqi-cell ${val === 1 ? 'filled' : ''}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grace Days Row */}
      <div className="mutaqi-grace-row">
        <div className="mutaqi-grace-info">
          <div className="mutaqi-grace-title">
            <ShieldCheck size={14} strokeWidth={2.2} />
            <span>
              {graceUsedToday
                ? 'Grace day active today'
                : `${graceLeft} grace ${graceLeft === 1 ? 'day' : 'days'} left this week`}
            </span>
          </div>
          <p className="mutaqi-grace-sub">
            A grace day keeps your streak alive when you miss a day. You get two every week.
          </p>
        </div>
        <button
          type="button"
          className={`streak-pause-btn ${graceUsedToday ? 'active' : ''}`}
          style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
          onClick={handleUseGrace}
        >
          {graceUsedToday ? 'Undo' : 'Use grace'}
        </button>
      </div>

      {/* "This week" Segmented Circular Rings */}
      <div className="mutaqi-week-section">
        <div className="mutaqi-week-title">This week</div>
        <div className="mutaqi-week-rings">
          {weekRings.map((day, idx) => (
            <button
              key={day.num}
              type="button"
              className="mutaqi-week-col"
              onClick={() => handleTapRing(idx)}
              title="Tap to update daily ring"
            >
              <SegmentedDayRing
                filledSegments={day.segments}
                isToday={day.status === 'today'}
                label={day.num}
              />
              <span className={`mutaqi-week-dow ${day.status === 'today' ? 'today' : ''}`}>
                {day.dow}
              </span>
            </button>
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
