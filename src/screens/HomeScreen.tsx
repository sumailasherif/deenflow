import React, { useState } from 'react'
import { Check, Plus, Share2, Star, UserPlus } from 'lucide-react'
import {
  GemFacetIcon,
  PagesDocIcon,
  VersesStackIcon,
} from '../components/DeenflowIcons'
import { DeenflowMark } from '../components/DeenflowLogo'
import { QuranStatsPanel } from '../components/QuranStatsPanel'
import { COMMUNITY_PEERS } from '../data/initialData'
import { CircleFriend, DailyGoal } from '../types'

interface HomeScreenProps {
  userName?: string
  goals: DailyGoal[]
  dailyPageGoal: number
  onChangeDailyPageGoal: (pages: number) => void
  hasanat: number
  versesReadToday: number
  pagesReadToday: number
  circleFriends: CircleFriend[]
  onAddFriend: (name: string) => void
  onSendSalam: (name: string) => void
  onToggleGoal: (id: string) => void
  onAddGoal: (title: string) => void
  onOpenQuran: () => void
  onCopyInvite: () => void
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

type LeaderboardMetric = 'hasanat' | 'productivity' | 'streaks'
type LeaderboardScope = 'friends' | 'community'
type HeatmapMode = 'spiritual' | 'productivity'

const SPIRITUAL_HEATMAP = [
  2, 3, 2, 1, 3, 3, 2, 0, 2, 3, 3, 2, 1, 3,
  3, 2, 3, 2, 0, 2, 3, 3, 2, 3, 1, 3, 3, 3,
]

const PRODUCTIVITY_HEATMAP = [
  1, 2, 3, 2, 2, 0, 1, 2, 3, 3, 2, 1, 0, 2,
  2, 3, 3, 2, 2, 1, 3, 2, 3, 3, 2, 2, 3, 3,
]

function formatHasanat(val: number): string {
  if (val >= 1000) {
    return `${(val / 1000).toFixed(1)}k`
  }
  return String(val)
}

function getMetricValue(person: CircleFriend, metric: LeaderboardMetric): number {
  if (metric === 'hasanat') return person.hasanat ?? 0
  if (metric === 'productivity') {
    return (person.focusHoursWeek ?? 0) * 10 + (person.goalsCompletedWeek ?? 0)
  }
  return (person.streakDays ?? 0) + (person.productivityStreak ?? 0)
}

function formatMetricScore(person: CircleFriend, metric: LeaderboardMetric): string {
  if (metric === 'hasanat') return `${formatHasanat(person.hasanat ?? 0)} hasanat`
  if (metric === 'productivity') {
    return `${(person.focusHoursWeek ?? 0).toFixed(1)}h · ${person.goalsCompletedWeek ?? 0} goals`
  }
  return `${person.streakDays ?? 0}d faith · ${person.productivityStreak ?? 0}d focus`
}

function formatMetricShort(person: CircleFriend, metric: LeaderboardMetric): string {
  if (metric === 'hasanat') return formatHasanat(person.hasanat ?? 0)
  if (metric === 'productivity') return `${(person.focusHoursWeek ?? 0).toFixed(1)}h`
  return `${(person.streakDays ?? 0) + (person.productivityStreak ?? 0)}d`
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  userName,
  goals,
  dailyPageGoal,
  onChangeDailyPageGoal,
  hasanat,
  versesReadToday,
  pagesReadToday,
  circleFriends,
  onAddFriend,
  onSendSalam,
  onToggleGoal,
  onAddGoal,
  onOpenQuran,
  onCopyInvite,
  onOpenWelcome,
}) => {
  const [homeView, setHomeView] = useState<'today' | 'stats'>('today')
  const [streakDays, setStreakDays] = useState(INITIAL_WEEK_STREAK)
  const [streakPaused, setStreakPaused] = useState(false)
  const [coachDismissed, setCoachDismissed] = useState(false)
  const [referralInvites, setReferralInvites] = useState(3)
  const [heatmapMode, setHeatmapMode] = useState<HeatmapMode>('spiritual')
  const [lbMetric, setLbMetric] = useState<LeaderboardMetric>('hasanat')
  const [lbScope, setLbScope] = useState<LeaderboardScope>('friends')
  const [newGoal, setNewGoal] = useState('')
  const [newFriend, setNewFriend] = useState('')

  const doneCount = goals.filter((g) => g.done).length
  const totalCount = goals.length
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)
  const missedCount = streakDays.filter((d) => d.status === 'missed').length
  const activeStreak = 11 + streakDays.filter((d) => d.status === 'done').length - 3
  const coachMode: 'ease' | 'levelup' = missedCount >= 2 ? 'ease' : 'levelup'
  const youRecord = circleFriends.find((f) => f.isYou)
  const productivityStreak =
    (youRecord?.productivityStreak ?? 9) + (doneCount === totalCount && totalCount > 0 ? 1 : 0)

  const pool =
    lbScope === 'community' ? [...circleFriends, ...COMMUNITY_PEERS] : circleFriends
  const rankedCircle = [...pool].sort(
    (a, b) => getMetricValue(b, lbMetric) - getMetricValue(a, lbMetric)
  )
  const podiumOrder = [rankedCircle[1], rankedCircle[0], rankedCircle[2]].filter(
    (item): item is CircleFriend => Boolean(item)
  )
  const yourRankIdx = rankedCircle.findIndex((p) => p.isYou)
  const nextAbove = yourRankIdx > 0 ? rankedCircle[yourRankIdx - 1] : null
  const heatmapData =
    heatmapMode === 'spiritual' ? SPIRITUAL_HEATMAP : PRODUCTIVITY_HEATMAP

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

        {/* Calm 2-Tab Switch so Home stays focused without overwhelming */}
        <div className="home-view-tabs" role="tablist" aria-label="Home view">
          <button
            type="button"
            role="tab"
            aria-selected={homeView === 'today'}
            className={`home-view-tab ${homeView === 'today' ? 'active' : ''}`}
            onClick={() => setHomeView('today')}
          >
            Today&apos;s flow
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={homeView === 'stats'}
            className={`home-view-tab ${homeView === 'stats' ? 'active' : ''}`}
            onClick={() => setHomeView('stats')}
          >
            Stats &amp; Circle
          </button>
        </div>

        {homeView === 'today' ? (
        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-5">
            {/* Dual Streak Overview: Spiritual Streak + Productivity Streak */}
            <div className="dual-streak-grid" aria-label="Spiritual and productivity streaks">
              <div className="streak-stat-card spiritual">
                <span className="streak-stat-kicker">Spiritual streak</span>
                <span className="streak-stat-val">
                  {streakPaused ? 'Paused' : `${activeStreak} days`}
                </span>
                <span className="streak-stat-sub">Salah &amp; Qur&apos;an · Best 21d</span>
              </div>
              <div className="streak-stat-card productivity">
                <span className="streak-stat-kicker">Productivity streak</span>
                <span className="streak-stat-val">{productivityStreak} days</span>
                <span className="streak-stat-sub">
                  {(youRecord?.focusHoursWeek ?? 14).toFixed(1)}h focus · {doneCount}/{totalCount} today
                </span>
              </div>
            </div>

            {/* 7-Day Streak Strip with Pause Rest Toggle */}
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
            <section className="hero-lime-card mb-3" aria-label="Next prayer">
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

            {/* Mint Goal Banner (Quick Jump to Qur'an) */}
            <section className="quran-goal-banner" aria-label="Reading goal">
              <div className="quran-goal-banner-top">
                <div>
                  <div className="quran-goal-banner-title">Goal</div>
                  <div className="quran-goal-banner-sub">2 Al-Baqarah | 153/286</div>
                </div>
                <span className="quran-goal-check" aria-hidden="true">
                  <Check size={18} strokeWidth={3} />
                </span>
              </div>
              <button type="button" className="quran-goal-read-btn" onClick={onOpenQuran}>
                Read More
              </button>
            </section>

            {/* Daily Commitment Selector + Adaptive Smart Goal Coach */}
            <section className="commit-card" style={{ marginTop: 0 }} aria-label="Daily Quran commitment">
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

              {!coachDismissed && (
                <div className={`coach-nudge-box ${coachMode === 'ease' ? 'gentle' : ''}`}>
                  <p className="coach-nudge-text">
                    {coachMode === 'ease' ? (
                      <>
                        <strong>Smart Coach:</strong> Missed a couple of days? Easing to{' '}
                        <strong>{Math.max(1, dailyPageGoal - 1)} page/day</strong> protects your long-term habit.
                      </>
                    ) : (
                      <>
                        <strong>Smart Coach:</strong> You&apos;re on a roll! Ready to step up to{' '}
                        <strong>{Math.min(10, dailyPageGoal + 1)} pages/day</strong>?
                      </>
                    )}
                  </p>
                  <div className="coach-nudge-actions">
                    <button
                      type="button"
                      className="coach-btn-primary"
                      onClick={() => {
                        const next =
                          coachMode === 'ease'
                            ? Math.max(1, dailyPageGoal - 1)
                            : Math.min(10, dailyPageGoal + 1)
                        onChangeDailyPageGoal(next)
                        setCoachDismissed(true)
                      }}
                    >
                      {coachMode === 'ease' ? 'Ease goal' : 'Increase goal'}
                    </button>
                    <button
                      type="button"
                      className="coach-btn-ghost"
                      onClick={() => setCoachDismissed(true)}
                    >
                      {coachMode === 'ease' ? 'Keep trying' : 'Not yet'}
                    </button>
                  </div>
                </div>
              )}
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
            </section>
          </div>
        </div>
        ) : (
        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-5">
            {/* Quranly Page-1 Goal Banner + Today/Week/All + 2x2 Stat Grid */}
            <QuranStatsPanel
              goalSubtitle="2 Al-Baqarah | 153/286"
              ctaLabel="Read More"
              onCtaClick={onOpenQuran}
              hasanatToday={hasanat}
              versesToday={versesReadToday}
              pagesToday={pagesReadToday}
            />

            {/* 28-Day Consistency Heatmap */}
            <section className="streak-strip-card" aria-label="28-day consistency heatmap">
              <div className="heatmap-header">
                <span className="heatmap-title">Last 28 days consistency</span>
                <div className="lb-scope-group" role="group" aria-label="Heatmap type">
                  <button
                    type="button"
                    className={`lb-scope-btn ${heatmapMode === 'spiritual' ? 'active' : ''}`}
                    onClick={() => setHeatmapMode('spiritual')}
                  >
                    Spiritual
                  </button>
                  <button
                    type="button"
                    className={`lb-scope-btn ${heatmapMode === 'productivity' ? 'active' : ''}`}
                    onClick={() => setHeatmapMode('productivity')}
                  >
                    Productivity
                  </button>
                </div>
              </div>
              <div className="heatmap-grid">
                {heatmapData.map((lvl, i) => {
                  const cls =
                    lvl === 0
                      ? ''
                      : heatmapMode === 'spiritual'
                        ? `lvl-${lvl}`
                        : `prod-${lvl}`
                  return <span key={i} className={`heatmap-cell ${cls}`} />
                })}
              </div>
            </section>

            {/* Action Banners: Quranic Gems · Referral Invite · Bonus Hasanat */}
            <div className="promo-banner-stack">
              <button type="button" className="promo-banner gems" onClick={onOpenQuran}>
                <div>
                  <div className="promo-banner-title">Quranic Gems</div>
                  <div className="promo-banner-sub">Daily reflections &amp; tadabbur — start now</div>
                </div>
                <GemFacetIcon size={28} />
              </button>

              <button
                type="button"
                className="promo-banner invite"
                onClick={() => {
                  setReferralInvites((c) => c + 1)
                  onCopyInvite()
                }}
              >
                <div>
                  <div className="promo-banner-title">Invite your friends</div>
                  <div className="promo-banner-sub">
                    {referralInvites} friends invited · +{(referralInvites * 400).toLocaleString()} referral hasanat
                  </div>
                </div>
                <Share2 size={20} strokeWidth={2} style={{ color: '#F6A264', flexShrink: 0 }} />
              </button>

              <div className="promo-banner bonus">
                <div>
                  <div className="promo-banner-sub">Community Bonus Hasanat</div>
                  <div className="promo-banner-title" style={{ fontSize: 19, color: 'var(--accent-lime)' }}>
                    6.3M
                  </div>
                </div>
                <Star size={22} strokeWidth={2} style={{ color: '#F6A264', flexShrink: 0 }} />
              </div>
            </div>

            <div className="stat-tiles-grid" style={{ marginBottom: 0 }}>
              <div className="stat-tile-card mint">
                <PagesDocIcon size={26} />
                <span className="stat-tile-lbl">Read in a day</span>
                <span className="stat-tile-val" style={{ fontSize: 16 }}>127 Verses</span>
              </div>
              <div className="stat-tile-card sky">
                <VersesStackIcon size={26} />
                <span className="stat-tile-lbl">Reading Right now</span>
                <span className="stat-tile-val" style={{ fontSize: 16 }}>1,248 People</span>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-7">
            {/* Multi-Tab Leaderboard & Accountability Circle */}
            <section className="circle-card" style={{ marginTop: 0 }} aria-label="Leaderboard and accountability circle">
              <div className="section-row" style={{ marginBottom: 4 }}>
                <h2 className="section-title" style={{ fontSize: 16.5 }}>
                  Leaderboard &amp; Circle
                </h2>
                <div className="lb-scope-group" role="group" aria-label="Leaderboard scope">
                  <button
                    type="button"
                    className={`lb-scope-btn ${lbScope === 'friends' ? 'active' : ''}`}
                    onClick={() => setLbScope('friends')}
                  >
                    Friends
                  </button>
                  <button
                    type="button"
                    className={`lb-scope-btn ${lbScope === 'community' ? 'active' : ''}`}
                    onClick={() => setLbScope('community')}
                  >
                    Community
                  </button>
                </div>
              </div>

              <div className="lb-controls">
                <div className="lb-tabs" role="tablist" aria-label="Leaderboard metric">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lbMetric === 'hasanat'}
                    className={`lb-tab ${lbMetric === 'hasanat' ? 'active' : ''}`}
                    onClick={() => setLbMetric('hasanat')}
                  >
                    Hasanat
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lbMetric === 'productivity'}
                    className={`lb-tab ${lbMetric === 'productivity' ? 'active' : ''}`}
                    onClick={() => setLbMetric('productivity')}
                  >
                    Productivity
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={lbMetric === 'streaks'}
                    className={`lb-tab ${lbMetric === 'streaks' ? 'active' : ''}`}
                    onClick={() => setLbMetric('streaks')}
                  >
                    Streaks
                  </button>
                </div>
              </div>

              {yourRankIdx >= 0 && (
                <div className="lb-rank-banner">
                  <span>
                    You&apos;re <strong>#{yourRankIdx + 1}</strong> in{' '}
                    {lbScope === 'friends' ? 'Friends Circle' : 'Community'}
                  </span>
                  <span>
                    {nextAbove
                      ? `Right behind ${nextAbove.name}`
                      : 'Leading the board!'}
                  </span>
                </div>
              )}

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
                          {formatMetricShort(person, lbMetric)}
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
                        {formatMetricScore(person, lbMetric)}
                      </div>
                    </div>
                    <span className="circle-row-score">
                      {formatMetricShort(person, lbMetric)}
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
          </div>
        </div>
        )}
      </div>
    </div>
  )
}
