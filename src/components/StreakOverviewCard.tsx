import React, { useState } from 'react'
import { Share2, ShieldCheck } from 'lucide-react'
import { HomeArchIcon, QuranIcon, ScheduleIcon } from './DeenflowIcons'

type StreakMode = 'spiritual' | 'productivity'
type DayStatus = 'done' | 'missed' | 'today' | 'open'

interface StreakOverviewCardProps {
  spiritualStreak: number
  productivityStreak: number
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

// 5 rows (Mon..Sun compressed into 5 visual rows) x 16 columns for a crisp multi-month matrix
const MONTHS = ['Sep', 'Oct', 'Nov', 'Dec']
const ROW_LABELS = ['Mon', '', 'Wed', '', 'Sun']

const SPIRITUAL_MATRIX: number[][] = [
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

const PRODUCTIVITY_MATRIX: number[][] = [
  [1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
]

/** 5-segment circular ring inspired by Mutaqi's "This week" prayer rings */
const SegmentedDayRing: React.FC<{
  filledSegments: number
  isToday: boolean
  isProductivity: boolean
  label: string
}> = ({ filledSegments, isToday, isProductivity, label }) => {
  const size = 38
  const r = 15.5
  const cx = size / 2
  const cy = size / 2
  const total = 5
  const circumference = 2 * Math.PI * r
  const gap = 3.2
  const segLen = (circumference - gap * total) / total
  const activeColor = isProductivity ? '#F2A154' : isToday ? '#DAF037' : '#60DEB8'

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
  spiritualStreak,
  productivityStreak,
  focusHoursWeek,
  goalsDoneToday,
  goalsTotalToday,
  onShareStreak,
}) => {
  const [mode, setMode] = useState<StreakMode>('spiritual')
  const [graceLeft, setGraceLeft] = useState<number>(2)
  const [graceUsedToday, setGraceUsedToday] = useState<boolean>(false)
  const [weekRings, setWeekRings] = useState(WEEK_RINGS)

  const isProd = mode === 'productivity'
  const streakCount = isProd ? productivityStreak : spiritualStreak
  const matrix = isProd ? PRODUCTIVITY_MATRIX : SPIRITUAL_MATRIX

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
    const summary = isProd
      ? `Productivity Streak: ${productivityStreak} days · ${focusHoursWeek.toFixed(1)}h focus this week on DeenFlow`
      : `Spiritual Streak: ${spiritualStreak} days · 124 prayers logged · 22 surahs read on DeenFlow`
    onShareStreak(summary)
  }

  return (
    <section className="mutaqi-streak-card" aria-label="Streak and rhythm overview">
      {/* Header row with Spiritual / Productivity switch */}
      <div className="mutaqi-top-row">
        <span className="mutaqi-overview-title">Overview</span>
        <div className="lb-scope-group" role="tablist" aria-label="Streak mode">
          <button
            type="button"
            role="tab"
            aria-selected={!isProd}
            className={`lb-scope-btn ${!isProd ? 'active' : ''}`}
            onClick={() => setMode('spiritual')}
          >
            Spiritual
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isProd}
            className={`lb-scope-btn ${isProd ? 'active' : ''}`}
            onClick={() => setMode('productivity')}
          >
            Productivity
          </button>
        </div>
      </div>

      {/* Centerpiece: Left Stat · Giant Streak Number · Right Stat */}
      <div className="mutaqi-hero-row">
        <div className="mutaqi-side-stat">
          <span className="mutaqi-side-icon">
            {isProd ? <ScheduleIcon size={20} strokeWidth={1.85} /> : <HomeArchIcon size={20} strokeWidth={1.85} />}
          </span>
          <strong className="mutaqi-side-val">
            {isProd ? `${focusHoursWeek.toFixed(1)}h` : '124'}
          </strong>
          <span className="mutaqi-side-lbl">{isProd ? 'Focus hrs' : 'Prayers'}</span>
        </div>

        <div className="mutaqi-center-streak">
          <div className={`mutaqi-big-num ${isProd ? 'prod' : ''}`}>{streakCount}</div>
          <div className="mutaqi-big-lbl">
            {isProd ? 'Days Focus Streak' : 'Days Streak'}
          </div>
        </div>

        <div className="mutaqi-side-stat">
          <span className="mutaqi-side-icon">
            <QuranIcon size={20} strokeWidth={1.85} />
          </span>
          <strong className="mutaqi-side-val">
            {isProd ? `${goalsDoneToday}/${goalsTotalToday}` : '22'}
          </strong>
          <span className="mutaqi-side-lbl">{isProd ? 'Goals today' : 'Surahs read'}</span>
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
          {matrix.map((row, rIdx) => (
            <div key={rIdx} className="mutaqi-matrix-row">
              <span className="mutaqi-row-lbl">{ROW_LABELS[rIdx]}</span>
              <div className="mutaqi-matrix-cells">
                {row.map((val, cIdx) => (
                  <span
                    key={cIdx}
                    className={`mutaqi-cell ${
                      val === 1 ? (isProd ? 'filled-prod' : 'filled') : ''
                    }`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grace Days Row (guilt-free streak protection) */}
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
              title="Tap to log prayer/habit ring segment"
            >
              <SegmentedDayRing
                filledSegments={day.segments}
                isToday={day.status === 'today'}
                isProductivity={isProd}
                label={day.num}
              />
              <span className={`mutaqi-week-dow ${day.status === 'today' ? 'today' : ''}`}>
                {day.dow}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 4-Tile Prayer / Productivity Breakdown */}
      <div className="mutaqi-breakdown-grid">
        {isProd ? (
          <>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: '#FFFFFF' }}>24</strong>
              <span>Goals done</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: 'var(--accent-mint)' }}>19</strong>
              <span>On schedule</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: 'var(--cat-work)' }}>3</strong>
              <span>Shifted</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: 'var(--accent-lime)' }}>
                {focusHoursWeek.toFixed(1)}h
              </strong>
              <span>Deep work</span>
            </div>
          </>
        ) : (
          <>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: '#FFFFFF' }}>124</strong>
              <span>Total prayed</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: 'var(--accent-mint)' }}>113</strong>
              <span>On time</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: 'var(--cat-work)' }}>11</strong>
              <span>Late</span>
            </div>
            <div className="mutaqi-stat-mini">
              <strong style={{ color: '#F472B6' }}>1</strong>
              <span>Qadha owed</span>
            </div>
          </>
        )}
      </div>

      {/* Share My Streak CTA */}
      <button type="button" className="mutaqi-share-btn" onClick={handleShare}>
        <Share2 size={15} strokeWidth={2.3} />
        <span>Share my streak</span>
      </button>
    </section>
  )
}
