import React, { useState } from 'react'
import { CalendarPlus, Check, Download, Plus, RefreshCw, Upload } from 'lucide-react'
import { IslamicAgentIcon } from '../components/DeenflowIcons'
import {
  buildGoogleCalendarEventUrl,
  downloadDayIcs,
  fetchGoogleEventsForDay,
  isGoogleCalendarConfigured,
  pushBlocksToGoogleCalendar,
  requestGoogleCalendarToken,
} from '../lib/googleCalendar'
import { DayOption, ScheduleBlock } from '../types'

interface ScheduleScreenProps {
  days: DayOption[]
  selectedDayKey: string
  onSelectDay: (dayKey: string) => void
  blocks: ScheduleBlock[]
  onAddBlock: (time: string, title: string) => void
  onImportBlocks: (incoming: Omit<ScheduleBlock, 'id'>[]) => void
  onNotify: (msg: string) => void
  onOpenAi: () => void
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  days,
  selectedDayKey,
  onSelectDay,
  blocks,
  onAddBlock,
  onImportBlocks,
  onNotify,
  onOpenAi,
}) => {
  const [adding, setAdding] = useState(false)
  const [gcalOpen, setGcalOpen] = useState(false)
  const [gcalToken, setGcalToken] = useState<string | null>(null)
  const [gcalBusy, setGcalBusy] = useState(false)
  const [time, setTime] = useState('17:00')
  const [title, setTitle] = useState('')

  const gcalConfigured = isGoogleCalendarConfigured()

  const handleConnectGoogle = async () => {
    if (!gcalConfigured) {
      setGcalOpen(true)
      return
    }
    setGcalBusy(true)
    try {
      const token = await requestGoogleCalendarToken()
      setGcalToken(token)
      onNotify('Connected to Google Calendar')
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Google Calendar sign-in failed')
    } finally {
      setGcalBusy(false)
    }
  }

  const handleImportGoogle = async () => {
    if (!gcalToken) return
    setGcalBusy(true)
    try {
      const imported = await fetchGoogleEventsForDay(gcalToken, selectedDayKey)
      if (imported.length === 0) {
        onNotify('No Google Calendar events found for this day')
      } else {
        onImportBlocks(imported)
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not fetch Google events')
    } finally {
      setGcalBusy(false)
    }
  }

  const handlePushGoogle = async () => {
    if (!gcalToken || dayBlocks.length === 0) return
    setGcalBusy(true)
    try {
      const count = await pushBlocksToGoogleCalendar(gcalToken, dayBlocks)
      onNotify(`Synced ${count} blocks to Google Calendar`)
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not sync to Google Calendar')
    } finally {
      setGcalBusy(false)
    }
  }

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
              className={`schedule-chip-btn ${gcalOpen || gcalToken ? 'active' : ''}`}
              onClick={() => setGcalOpen((v) => !v)}
            >
              {gcalToken ? <Check size={14} strokeWidth={2.5} /> : <CalendarPlus size={14} strokeWidth={2.2} />}
              <span>{gcalToken ? 'Google synced' : 'Google Calendar'}</span>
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

        {gcalOpen && (
          <section className="gcal-sync-card" aria-label="Google Calendar sync">
            <div className="gcal-sync-top">
              <div>
                <div className="gcal-sync-title">Personal Google Calendar (Free)</div>
                <p className="gcal-sync-sub">
                  {gcalToken
                    ? 'Connected · import your Google events around salah or push today’s flow.'
                    : gcalConfigured
                      ? 'Sign in with Google for 2-way sync, or export today as an .ics file.'
                      : 'Export today immediately via .ics or per-block links — or add VITE_GOOGLE_CLIENT_ID in .env.local for live 2-way sync.'}
                </p>
              </div>
            </div>
            <div className="gcal-sync-actions">
              {gcalToken ? (
                <>
                  <button
                    type="button"
                    className="btn-mini-lime"
                    disabled={gcalBusy}
                    onClick={handleImportGoogle}
                  >
                    <RefreshCw size={12} /> Import {activeDay.dow} events
                  </button>
                  <button
                    type="button"
                    className="schedule-chip-btn"
                    disabled={gcalBusy || dayBlocks.length === 0}
                    onClick={handlePushGoogle}
                  >
                    <Upload size={12} /> Push {dayBlocks.length} blocks to Google
                  </button>
                </>
              ) : (
                gcalConfigured && (
                  <button
                    type="button"
                    className="btn-mini-lime"
                    disabled={gcalBusy}
                    onClick={handleConnectGoogle}
                  >
                    Connect Google Calendar
                  </button>
                )
              )}
              <button
                type="button"
                className="schedule-chip-btn"
                disabled={dayBlocks.length === 0}
                onClick={() => {
                  downloadDayIcs(selectedDayKey, dayBlocks)
                  onNotify(`Downloaded deenflow-${selectedDayKey}.ics`)
                }}
              >
                <Download size={13} />
                <span>Export {activeDay.dow} (.ics)</span>
              </button>
            </div>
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
                      <a
                        href={buildGoogleCalendarEventUrl(block)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="timeline-gcal-link"
                        title={`Add "${block.title}" to Google Calendar`}
                        aria-label={`Add ${block.title} to Google Calendar`}
                      >
                        <CalendarPlus size={14} strokeWidth={2} />
                      </a>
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
