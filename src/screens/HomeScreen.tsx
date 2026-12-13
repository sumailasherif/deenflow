import React, { useEffect, useState } from 'react'
import { Check, Moon, Plus, Share2, Star, Sun, UserPlus } from 'lucide-react'
import type { AppTheme } from '../hooks/useTheme'
import {
  GemFacetIcon,
  PagesDocIcon,
  VersesStackIcon,
} from '../components/DeenflowIcons'
import { DeenflowMark } from '../components/DeenflowLogo'
import { QuranStatsPanel } from '../components/QuranStatsPanel'
import { StreakOverviewCard } from '../components/StreakOverviewCard'
import { COMMUNITY_PEERS } from '../data/initialData'
import { CircleFriend, DailyGoal } from '../types'
import { getCurrentStreak, getLocalDateKey, getRecentLocalDateKeys } from '../lib/streak'
import {
  addPrayerDateDays,
  DAILY_PRAYERS,
  fetchMauritiusPrayerTimes,
  findNextPrayer,
  formatPrayerTime,
  getMauritiusClockSeconds,
  getMauritiusPrayerDate,
  parsePrayerTimeSeconds,
  PrayerTimesForDate,
} from '../lib/prayerTimes'

interface HomeScreenProps {
  userName?: string
  theme: AppTheme
  onToggleTheme: () => void
  goals: DailyGoal[]
  dailyPageGoal: number
  onChangeDailyPageGoal: (pages: number) => void
  hasanat: number
  versesReadToday: number
  pagesReadToday: number
  activityDates: string[] | null
  circleFriends: CircleFriend[]
  onAddFriend: (name: string) => void
  onSendSalam: (name: string) => void
  onToggleGoal: (id: string) => void
  onAddGoal: (title: string) => void
  onOpenQuran: () => void
  onCopyInvite: () => void
  onOpenWelcome: () => void
}

const PAGE_COMMITMENTS = [1, 2, 4, 10]

function formatPrayerCountdown(secondsUntil: number): string {
  const minutes = Math.max(0, Math.ceil(secondsUntil / 60))
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (hours === 0) return `${minutes}m`
  return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`
}

type LeaderboardMetric = 'hasanat' | 'productivity' | 'streaks'
type LeaderboardScope = 'friends' | 'community'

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
  theme,
  onToggleTheme,
  goals,
  dailyPageGoal,
  onChangeDailyPageGoal,
  hasanat,
  versesReadToday,
  pagesReadToday,
  activityDates,
  circleFriends,
  onAddFriend,
  onSendSalam,
  onToggleGoal,
  onAddGoal,
  onOpenQuran,
  onCopyInvite,
  onOpenWelcome,
}) => {
  const homeView = 'today'
  const [coachDismissed, setCoachDismissed] = useState(false)
  const [referralInvites, setReferralInvites] = useState(3)
  const [lbMetric, setLbMetric] = useState<LeaderboardMetric>('hasanat')
  const [lbScope, setLbScope] = useState<LeaderboardScope>('friends')
  const [newGoal, setNewGoal] = useState('')
  const [newFriend, setNewFriend] = useState('')
  const [prayerClockNow, setPrayerClockNow] = useState(() => new Date())
  const [prayerTimes, setPrayerTimes] = useState<{
    today: PrayerTimesForDate
    tomorrow: PrayerTimesForDate
  } | null>(null)
  const [prayerLoading, setPrayerLoading] = useState(true)
  const [prayerError, setPrayerError] = useState<string | null>(null)
  const prayerTodayDate = getMauritiusPrayerDate(prayerClockNow)
  const prayerTomorrowDate = addPrayerDateDays(prayerTodayDate, 1)

  const doneCount = goals.filter((g) => g.done).length
  const totalCount = goals.length
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)
  const todayKey = getLocalDateKey()
  const activeStreak = activityDates ? getCurrentStreak(activityDates, todayKey) : 0
  const activityDaySet = new Set(activityDates ?? [])
  const recentActivityDays = getRecentLocalDateKeys(28).map((dateKey) => ({
    dateKey,
    active: activityDaySet.has(dateKey),
  }))
  const coachMode: 'ease' | 'levelup' = doneCount < 2 ? 'ease' : 'levelup'
  const youRecord = circleFriends.find((f) => f.isYou)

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
  const nextPrayer = findNextPrayer(
    prayerTimes?.today ?? null,
    prayerTimes?.tomorrow ?? null,
    prayerClockNow
  )
  const currentMauritiusSeconds = getMauritiusClockSeconds(prayerClockNow)
  const prayerSchedule = DAILY_PRAYERS.map(({ name, key }) => {
    const time = prayerTimes?.today.timings[key] ?? ''
    const prayerSeconds = parsePrayerTimeSeconds(time)
    const state =
      prayerSeconds === null
        ? 'upcoming'
        : nextPrayer && !nextPrayer.isTomorrow && nextPrayer.name === key
          ? 'next'
          : prayerSeconds < currentMauritiusSeconds
            ? 'done'
            : 'upcoming'
    return { name, time, state }
  })

  useEffect(() => {
    const intervalId = window.setInterval(() => setPrayerClockNow(new Date()), 30_000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    let cancelled = false
    setPrayerLoading(true)
    setPrayerError(null)
    setPrayerTimes(null)

    Promise.all([
      fetchMauritiusPrayerTimes(prayerTodayDate),
      fetchMauritiusPrayerTimes(prayerTomorrowDate),
    ])
      .then(([today, tomorrow]) => {
        if (!cancelled) setPrayerTimes({ today, tomorrow })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPrayerError(
            error instanceof Error ? error.message : 'Prayer times are unavailable right now.'
          )
        }
      })
      .finally(() => {
        if (!cancelled) setPrayerLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [prayerTodayDate, prayerTomorrowDate])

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
        <header className="screen-header home-header">
          <div>
            <p className="screen-eyebrow">
              {userName ? `Assalamu alaikum, ${userName}` : 'Assalamu alaikum'}
            </p>
            <h1 className="screen-title home-title">Your day, in flow</h1>
            <div className="community-pulse">
              <span className="community-pulse-dot" aria-hidden="true" />
              <span>1,248 Muslims reading &amp; reflecting now</span>
            </div>
          </div>

          <div className="home-header-actions">
            <button
              type="button"
              className="theme-toggle-icon-btn d-lg-none"
              onClick={onToggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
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

        <div className="home-streak-row">
          <span className="streak-pill">
            {activityDates === null
              ? 'Loading streak'
              : activeStreak > 0
                ? `${activeStreak} day streak`
                : 'Start your streak'}
          </span>
        </div>

        {homeView === 'today' ? (
        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-5">
            {/* Unified Streak & Rhythm Card */}
            <StreakOverviewCard
              streakDays={activeStreak}
              activityDates={activityDates ?? []}
              activityHistoryUnavailable={activityDates === null}
              focusHoursWeek={youRecord?.focusHoursWeek ?? 14}
              goalsDoneToday={doneCount}
              goalsTotalToday={totalCount}
              onShareStreak={(summary) => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(summary).catch(() => {})
                }
                onCopyInvite()
              }}
            />

            {/* Pillars-inspired Hero Card with 5-Prayer Rhythm Rail */}
            <section className="hero-lime-card mb-3" aria-label="Next prayer in Port Louis">
              <p className="hero-kicker" aria-live="polite">
                {prayerLoading
                  ? 'Loading prayer times…'
                  : prayerError
                    ? 'Prayer times unavailable'
                    : `Next prayer${nextPrayer?.isTomorrow ? ' · tomorrow' : ''} · in ${
                        nextPrayer ? formatPrayerCountdown(nextPrayer.secondsUntil) : '--'
                      }`}
              </p>
              <div className="next-prayer-row">
                <div>
                  <div className="next-prayer-name">
                    {prayerLoading ? 'Loading…' : prayerError ? 'Unavailable' : nextPrayer?.name ?? '--'}
                  </div>
                </div>
                <div className="prayer-time-pill">
                  {nextPrayer ? formatPrayerTime(nextPrayer.time) : '--'}
                </div>
              </div>

              <div className="five-prayer-rail" aria-label="Daily prayers">
                {prayerSchedule.map((p) => (
                  <div key={p.name} className={`five-prayer-item ${p.state}`}>
                    <span>{p.name}</span>
                    <small>{p.time ? formatPrayerTime(p.time) : '--'}</small>
                  </div>
                ))}
              </div>
              <p className="prayer-location-note">
                {prayerError
                  ? prayerError
                  : `${prayerTimes?.today.location ?? 'Port Louis, Mauritius'} · MWL`}
              </p>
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

            {/* 28-Day Unified Streak Heatmap */}
            <section className="streak-strip-card" aria-label="28-day streak heatmap">
              <div className="heatmap-header">
                <span className="heatmap-title">Activity · last 28 days</span>
                <span className="section-meta-lime" style={{ fontSize: 12 }}>
                  {recentActivityDays.filter((day) => day.active).length} active days
                </span>
              </div>
              <div className="heatmap-grid">
                {recentActivityDays.map(({ dateKey, active }) => (
                  <span
                    key={dateKey}
                    className={`heatmap-cell ${active ? 'lvl-3' : ''}`}
                    title={`${dateKey}: ${active ? 'activity recorded' : 'no activity'}`}
                  />
                ))}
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
