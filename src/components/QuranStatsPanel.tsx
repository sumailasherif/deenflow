import React, { useState } from 'react'
import { Check } from 'lucide-react'
import {
  FocusClockIcon,
  HasanatHeartIcon,
  PagesDocIcon,
  VersesStackIcon,
} from './DeenflowIcons'

export type StatTimeframe = 'today' | 'week' | 'all'

interface QuranStatsPanelProps {
  goalSubtitle: string
  ctaLabel: string
  onCtaClick: () => void
  hasanatToday: number
  versesToday: number
  pagesToday: number
  minutesToday?: number
}

function fmtHasanat(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`
  if (val >= 1000) return `${(val / 1000).toFixed(1)}K`
  return String(val)
}

export const QuranStatsPanel: React.FC<QuranStatsPanelProps> = ({
  goalSubtitle,
  ctaLabel,
  onCtaClick,
  hasanatToday,
  versesToday,
  pagesToday,
  minutesToday = 14,
}) => {
  const [timeframe, setTimeframe] = useState<StatTimeframe>('today')

  const stats =
    timeframe === 'today'
      ? {
          hasanat: fmtHasanat(hasanatToday),
          verses: String(versesToday).padStart(2, '0'),
          time: `${minutesToday}m`,
          pages: String(pagesToday).padStart(2, '0'),
        }
      : timeframe === 'week'
        ? {
            hasanat: fmtHasanat(hasanatToday * 5 + 6200),
            verses: String(versesToday * 6 + 18),
            time: '1h 42m',
            pages: String(pagesToday * 5 + 4),
          }
        : {
            hasanat: fmtHasanat(hasanatToday * 22 + 48000),
            verses: String(versesToday * 28 + 142),
            time: '14h 20m',
            pages: String(pagesToday * 24 + 38),
          }

  return (
    <div>
      {/* Mint Goal Card (from reference Page 1) */}
      <section className="quran-goal-banner" aria-label="Reading goal">
        <div className="quran-goal-banner-top">
          <div>
            <div className="quran-goal-banner-title">Goal</div>
            <div className="quran-goal-banner-sub">{goalSubtitle}</div>
          </div>
          <span className="quran-goal-check" aria-hidden="true">
            <Check size={18} strokeWidth={3} />
          </span>
        </div>
        <button type="button" className="quran-goal-read-btn" onClick={onCtaClick}>
          {ctaLabel}
        </button>
      </section>

      {/* Today / Week / All Toggle */}
      <div className="timeframe-tabs" role="tablist" aria-label="Stats timeframe">
        {(['today', 'week', 'all'] as const).map((tf) => (
          <button
            key={tf}
            type="button"
            role="tab"
            aria-selected={timeframe === tf}
            className={`timeframe-tab ${timeframe === tf ? 'active' : ''}`}
            onClick={() => setTimeframe(tf)}
          >
            {tf === 'today' ? 'Today' : tf === 'week' ? 'Week' : 'All'}
          </button>
        ))}
      </div>

      {/* 2x2 Stat Card Grid: Hasanat · Verses · Time · Pages */}
      <div className="stat-tiles-grid" aria-label="Reading statistics">
        <div className="stat-tile-card rose">
          <HasanatHeartIcon size={30} />
          <span className="stat-tile-lbl">Hasanat</span>
          <span className="stat-tile-val">{stats.hasanat}</span>
        </div>
        <div className="stat-tile-card sky">
          <VersesStackIcon size={30} />
          <span className="stat-tile-lbl">Verses</span>
          <span className="stat-tile-val">{stats.verses}</span>
        </div>
        <div className="stat-tile-card amber">
          <FocusClockIcon size={30} />
          <span className="stat-tile-lbl">Time</span>
          <span className="stat-tile-val">{stats.time}</span>
        </div>
        <div className="stat-tile-card mint">
          <PagesDocIcon size={30} />
          <span className="stat-tile-lbl">Pages</span>
          <span className="stat-tile-val">{stats.pages}</span>
        </div>
      </div>
    </div>
  )
}
