import React, { useState } from 'react'
import { Calendar, Check, Loader2, Plus, Unlink } from 'lucide-react'
import { IslamicAgentIcon } from '../components/DeenflowIcons'
import { getGoogleClientId, isGoogleCalendarConfigured } from '../lib/googleCalendar'
import { DayOption, ScheduleBlock } from '../types'

interface ScheduleScreenProps {
  days: DayOption[]
  selectedDayKey: string
  onSelectDay: (dayKey: string) => void
  blocks: ScheduleBlock[]
  onAddBlock: (time: string, title: string) => void
  gcalConnected: boolean
  gcalSyncing: boolean
  gcalLastSynced: string | null
  onConnectGoogle: (customClientId?: string) => Promise<void>
  onDisconnectGoogle: () => void
  onOpenAi: () => void
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  days,
  selectedDayKey,
  onSelectDay,
  blocks,
  onAddBlock,
  gcalConnected,
  gcalSyncing,
  gcalLastSynced,
  onConnectGoogle,
  onDisconnectGoogle,
  onOpenAi,
}) => {
  const [adding, setAdding] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [clientIdInput, setClientIdInput] = useState(() => getGoogleClientId())
  const [time, setTime] = useState('17:00')
  const [title, setTitle] = useState('')

  const activeDay = days.find((d) => d.key === selectedDayKey) ?? days[5]
  const dayBlocks = blocks
    .filter((b) => b.dayKey === selectedDayKey)
    .sort((a, b) => a.time.localeCompare(b.time))

  const nowThreshold = '14:18'
  const nowInsertIndex = dayBlocks.findIndex((b) => b.time > nowThreshold)
  const prayerCount = dayBlocks.filter((b) => b.category === 'prayer').length
  const focusCount = dayBlocks.length - prayerCount
  const nextBlock = nowInsertIndex >= 0 ? dayBlocks[nowInsertIndex] : null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = title.trim()
    if (!trimmed) return
    onAddBlock(time, trimmed)
    setTitle('')
    setAdding(false)
  }

  const handleGoogleButtonClick = async () => {
    if (gcalConnected) {
      setSetupOpen((v) => !v)
      return
    }
    if (isGoogleCalendarConfigured()) {
      try {
        await onConnectGoogle()
        setSetupOpen(false)
      } catch {
        setSetupOpen(true)
      }
    } else {
      setSetupOpen((v) => !v)
    }
  }

  const handleConnectWithId = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = clientIdInput.trim()
    if (!trimmed) return
    try {
      await onConnectGoogle(trimmed)
      setSetupOpen(false)
    } catch {
      // toast handled by App
    }
  }

  return (
    <div className="screen-scroll">
      <div className="container-lg px-0">
        <header className="screen-header">
          <div>
            <p className="screen-eyebrow">{activeDay.fullDate}</p>
            <h1 className="screen-title">Today&apos;s schedule</h1>
          </div>

          <div className="schedule-toolbar">
            <button
              type="button"
              className={`schedule-chip-btn ${gcalConnected ? 'active' : ''}`}
              onClick={handleGoogleButtonClick}
              disabled={gcalSyncing}
            >
              {gcalSyncing ? (
                <Loader2 size={14} className="qaf-spin" />
              ) : gcalConnected ? (
                <Check size={14} strokeWidth={2.6} />
              ) : (
                <Calendar size={14} strokeWidth={2.2} />
              )}
              <span>
                {gcalConnected
                  ? gcalLastSynced
                    ? `Google · Synced ${gcalLastSynced}`
                    : 'Google · Auto-sync'
                  : 'Connect Google Calendar'}
              </span>
            </button>
            <button
              type="button"
              className="schedule-chip-btn"
              onClick={() => setAdding((v) => !v)}
            >
              <Plus size={14} strokeWidth={2.5} />
              <span>Add block</span>
            </button>
            <button
              type="button"
              className="schedule-chip-btn"
              onClick={onOpenAi}
            >
              <IslamicAgentIcon size={15} strokeWidth={1.85} />
              <span>Rebalance</span>
            </button>
          </div>
        </header>

        <div className="week-strip" role="tablist" aria-label="Select day">
          {days.map((day) => {
            const isActive = day.key === selectedDayKey
            return (
              <button
                key={day.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`day-pill ${isActive ? 'active' : ''}`}
                onClick={() => onSelectDay(day.key)}
              >
                <span className="day-dow">{day.dow}</span>
                <span className="day-num">{day.dateNum}</span>
              </button>
            )
          })}
        </div>

        {setupOpen && (
          <section className="gcal-sync-card" aria-label="Google Calendar automatic sync">
            {gcalConnected ? (
              <div className="gcal-sync-actions" style={{ justifyContent: 'space-between' }}>
                <div>
                  <div className="gcal-sync-title">Google Calendar Auto-Sync Active</div>
                  <p className="gcal-sync-sub">
                    Your Google events appear automatically around salah, and new DeenFlow blocks sync straight back to Google Calendar.
                  </p>
                </div>
                <button
                  type="button"
                  className="schedule-chip-btn"
                  onClick={() => {
                    onDisconnectGoogle()
                    setSetupOpen(false)
                  }}
                >
                  <Unlink size={13} />
                  <span>Disconnect</span>
                </button>
              </div>
            ) : (
              <>
                <div>
                  <div className="gcal-sync-title">Connect Personal Google Calendar (Auto-Sync)</div>
                  <p className="gcal-sync-sub">
                    Paste your free Google OAuth Client ID once — DeenFlow will sign you in and keep your personal calendar synced automatically in both directions.
                  </p>
                </div>
                <form className="quick-add-row" style={{ marginTop: 0 }} onSubmit={handleConnectWithId}>
                  <input
                    type="text"
                    className="quick-add-input"
                    placeholder="xxxx.apps.googleusercontent.com"
                    value={clientIdInput}
                    onChange={(e) => setClientIdInput(e.target.value)}
                    aria-label="Google OAuth Client ID"
                  />
                  <button
                    type="submit"
                    className="quick-add-btn"
                    disabled={!clientIdInput.trim() || gcalSyncing}
                  >
                    {gcalSyncing ? 'Connecting…' : 'Connect & Sync'}
                  </button>
                </form>
              </>
            )}
          </section>
        )}

        {adding && (
          <form
            className="quick-add-row"
            style={{ marginTop: 0, marginBottom: 16 }}
            onSubmit={handleSubmit}
          >
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="Block time"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--accent-lime)',
                fontWeight: 700,
                fontSize: 13.5,
                outline: 'none',
              }}
            />
            <input
              type="text"
              className="quick-add-input"
              placeholder="Study block, Qur'an review, deep work…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
            <button type="submit" className="quick-add-btn" disabled={!title.trim()}>
              Save
            </button>
          </form>
        )}

        {dayBlocks.length > 0 && (
          <div className="schedule-summary-strip" aria-label="Schedule summary">
            <div className="schedule-summary-counts">
              <span>
                <strong>{prayerCount}</strong> {prayerCount === 1 ? 'prayer' : 'prayers'}
              </span>
              <span className="compact-metric-dot" aria-hidden="true">·</span>
              <span>
                <strong>{focusCount}</strong> focus {focusCount === 1 ? 'block' : 'blocks'}
              </span>
            </div>
            {nextBlock && (
              <span className="schedule-summary-next">
                Next: {nextBlock.title} · {nextBlock.time}
              </span>
            )}
          </div>
        )}

        <div className="timeline-list">
          {dayBlocks.length === 0 ? (
            <div className="feature-card" style={{ justifyContent: 'center', textAlign: 'center' }}>
              <div>
                <p className="feature-title">Open day</p>
                <p className="feature-desc">
                  Ask DeenFlow AI to build a prayer-anchored schedule for {activeDay.dow}.
                </p>
              </div>
            </div>
          ) : (
            dayBlocks.map((block, idx) => {
              const isPast = nowInsertIndex === -1 ? false : idx < nowInsertIndex
              const isNext = idx === nowInsertIndex
              const statusLabel = isNext ? 'Up next' : isPast ? 'Done' : null

              return (
                <React.Fragment key={block.id}>
                  {idx === nowInsertIndex && (
                    <div className="timeline-now-divider" aria-label="Current time indicator">
                      NOW · {nowThreshold}
                    </div>
                  )}
                  <div className="timeline-row">
                    <span
                      className="timeline-time"
                      style={block.category === 'prayer' ? { color: 'var(--accent-ink)' } : undefined}
                    >
                      {block.time}
                    </span>
                    <div className={`timeline-card ${block.category === 'prayer' ? 'prayer-anchor' : ''} ${isPast ? 'is-past' : ''}`}>
                      <span className={`timeline-bar ${block.category}`} />
                      <div className="timeline-card-body">
                        <div className="timeline-title">{block.title}</div>
                        <div className="timeline-sub">{block.subtitle}</div>
                      </div>
                      {statusLabel && (
                        <span className={`timeline-status-pill ${isNext ? 'next' : 'done'}`}>
                          {statusLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </React.Fragment>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
