import React, { useState } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import {
  FocusClockIcon,
  HasanatHeartIcon,
  PagesDocIcon,
  VersesStackIcon,
} from './DeenflowIcons'

type StatTimeframe = 'today' | 'week' | 'all'

interface QuranProgressPanelProps {
  goalSubtitle: string
  ctaLabel: string
  onCtaClick: () => void
  stats: {
    today: { hasanat: number; verses: number; seconds: number; pages: number }
    week: { hasanat: number; verses: number; seconds: number; pages: number }
    all: { hasanat: number; verses: number; seconds: number; pages: number }
  }
  dailyVerseGoal: number
  khatmVerseCount: number
  lastReadLabel: string
}

const numberFormat = new Intl.NumberFormat()

function safeValue(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function formatDuration(seconds: number): string {
  const total = Math.floor(safeValue(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainingSeconds = total % 60

  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0 && remainingSeconds > 0) return `${minutes}m ${remainingSeconds}s`
  if (minutes > 0) return `${minutes}m`
  return `${remainingSeconds}s`
}

export const QuranProgressPanel: React.FC<QuranProgressPanelProps> = ({
  goalSubtitle,
  ctaLabel,
  onCtaClick,
  stats,
  dailyVerseGoal,
  khatmVerseCount,
  lastReadLabel,
}) => {
  const [timeframe, setTimeframe] = useState<StatTimeframe>('today')
  const selectedStats = stats[timeframe]
  const versesToday = safeValue(stats.today.verses)
  const verseGoal = safeValue(dailyVerseGoal)
  const goalProgress = verseGoal > 0 ? Math.min(100, (versesToday / verseGoal) * 100) : 0

  const metrics = [
    {
      label: 'Hasanat',
      value: numberFormat.format(safeValue(selectedStats.hasanat)),
      icon: <HasanatHeartIcon size={27} />,
      color: 'rose',
    },
    {
      label: 'Verses',
      value: numberFormat.format(safeValue(selectedStats.verses)),
      icon: <VersesStackIcon size={27} />,
      color: 'sky',
    },
    {
      label: 'Time',
      value: formatDuration(selectedStats.seconds),
      icon: <FocusClockIcon size={27} />,
      color: 'amber',
    },
    {
      label: 'Pages',
      value: numberFormat.format(safeValue(selectedStats.pages)),
      icon: <PagesDocIcon size={27} />,
      color: 'mint',
    },
  ]

  return (
    <section className="quran-progress-panel" aria-label="Qur'an reading progress">
      <section className="quran-goal-banner" aria-labelledby="quran-progress-goal-title">
        <div className="quran-progress-goal-head">
          <div className="quran-progress-goal-mark" aria-hidden="true">
            <BookOpen size={19} strokeWidth={1.8} />
          </div>
          <div className="quran-progress-goal-copy">
            <p className="quran-progress-kicker">Your daily goal</p>
            <h2 className="quran-goal-banner-title" id="quran-progress-goal-title">
              {goalSubtitle}
            </h2>
          </div>
        </div>

        <div className="quran-progress-goal-detail">
          <span>
            {numberFormat.format(versesToday)} of {numberFormat.format(verseGoal)} verses
          </span>
          <span className="quran-progress-khatm">
            {numberFormat.format(Math.min(safeValue(khatmVerseCount), 6236))} / 6,236 khatm verses
          </span>
        </div>
        <div
          className="quran-progress-track"
          role="progressbar"
          aria-label="Daily verse goal progress"
          aria-valuemin={0}
          aria-valuemax={verseGoal || 1}
          aria-valuenow={Math.min(versesToday, verseGoal || 1)}
        >
          <span
            className="quran-progress-fill"
            style={{ transform: `scaleX(${goalProgress / 100})` }}
          />
        </div>

        <div className="quran-progress-last-read">
          <span className="quran-progress-last-read-label">Last read</span>
          <span className="quran-progress-last-read-value">{lastReadLabel}</span>
        </div>

        <button type="button" className="quran-goal-read-btn" onClick={onCtaClick}>
          <span>{ctaLabel}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>

      <div className="quran-progress-section-heading">
        <div>
          <p className="quran-progress-kicker">A quiet record</p>
          <h3 className="quran-progress-stats-title">Your reading</h3>
        </div>
        <span className="quran-progress-range-note" aria-live="polite">
          {timeframe === 'today' ? 'Today' : timeframe === 'week' ? 'This week' : 'All time'}
        </span>
      </div>

      <div className="timeframe-tabs" role="tablist" aria-label="Choose statistics timeframe">
        {(['today', 'week', 'all'] as const).map((period) => (
          <button
            key={period}
            type="button"
            role="tab"
            id={`quran-stats-tab-${period}`}
            aria-selected={timeframe === period}
            aria-controls="quran-stats-panel"
            tabIndex={timeframe === period ? 0 : -1}
            className={`timeframe-tab ${timeframe === period ? 'active' : ''}`}
            onClick={() => setTimeframe(period)}
          >
            {period === 'today' ? 'Today' : period === 'week' ? 'Week' : 'All'}
          </button>
        ))}
      </div>

      <div
        id="quran-stats-panel"
        className="stat-tiles-grid"
        role="tabpanel"
        aria-labelledby={`quran-stats-tab-${timeframe}`}
      >
        {metrics.map((metric) => (
          <article className={`stat-tile-card ${metric.color}`} key={metric.label}>
            <span className="stat-icon-medallion" aria-hidden="true">
              {metric.icon}
            </span>
            <span className="stat-tile-lbl">{metric.label}</span>
            <span className="stat-tile-val">{metric.value}</span>
          </article>
        ))}
      </div>
    </section>
  )
}
