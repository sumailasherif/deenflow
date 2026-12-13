import { Calendar, Check, Loader2 } from 'lucide-react'
import { IslamicAgentIcon } from '../components/DeenflowIcons'
import { getGoogleClientId, isGoogleCalendarConfigured } from '../lib/browserCalendar'
import React, { useState } from 'react'
import { CalendarDays, Link2, Plus, RefreshCw, Unlink } from 'lucide-react'
import { CompanionChatIcon } from '../components/DeenflowIcons'
import { DayOption, ScheduleBlock, ScheduleBlockStatus } from '../types'

function formatHijriDate(dayKey: string, style: 'short' | 'long' = 'long'): string {
  const [year, month, day] = dayKey.split('-').map(Number)
  const date = new Date(year, month - 1, day, 12)
  return new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: style === 'short' ? 'short' : 'long',
    ...(style === 'long' ? { year: 'numeric' } : {}),
  }).format(date)
}

interface ScheduleScreenProps {
  days: DayOption[]
  selectedDayKey: string
  onSelectDay: (dayKey: string) => void
  blocks: ScheduleBlock[]
  onAddBlock: (time: string, title: string) => void
  useBrowserCalendar: boolean
  gcalConnected: boolean
  gcalSyncing: boolean
  gcalLastSynced: string | null
  onConnectGoogle: (customClientId?: string) => Promise<void>
  onDisconnectGoogle: () => void
  onSetBlockStatus: (id: string, status: ScheduleBlockStatus) => void
  onRescheduleBlock: (id: string, time: string) => void
  onRebalance: () => void
  googleCalendarConnected: boolean
  googleCalendarEmail: string | null
  googleCalendarConfigured: boolean
  googleCalendarSetupMessage: string | null
  googleCalendarSyncing: boolean
  onConnectGoogleCalendar: () => void
  onSyncGoogleCalendar: () => void
  onDisconnectGoogleCalendar: () => void
}

function getBlockStatus(block: ScheduleBlock): ScheduleBlockStatus {
  return block.status ?? 'planned'
}

function getBlockDurationMinutes(block: ScheduleBlock): number {
  const hours = block.subtitle.match(/(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)/i)
  const minutes = block.subtitle.match(/(\d+)\s*(?:m|min|mins|minutes?)/i)
  const total =
    (hours ? Number(hours[1]) * 60 : 0) +
    (minutes ? Number(minutes[1]) : 0)
  return total > 0 ? Math.round(total) : 60
}

function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (!hours) return `${minutes} min`
  return minutes ? `${hours}h ${minutes}m` : `${hours}h`
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  days,
  selectedDayKey,
  onSelectDay,
  blocks,
  onAddBlock,
  useBrowserCalendar, gcalConnected, gcalSyncing, gcalLastSynced, onConnectGoogle, onDisconnectGoogle,
  onSetBlockStatus,
  onRescheduleBlock,
  onRebalance,
  googleCalendarConnected,
  googleCalendarEmail,
  googleCalendarConfigured,
  googleCalendarSetupMessage,
  googleCalendarSyncing,
  onConnectGoogleCalendar,
  onSyncGoogleCalendar,
  onDisconnectGoogleCalendar,
}) => {
  const [adding, setAdding] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [clientIdInput, setClientIdInput] = useState(() => getGoogleClientId())
  const [time, setTime] = useState('17:00')
  const [title, setTitle] = useState('')
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [editingTime, setEditingTime] = useState('')

  const activeDay = days.find((d) => d.key === selectedDayKey) ?? days[5]
  const dayBlocks = blocks
    .filter((b) => b.dayKey === selectedDayKey)
    .sort((a, b) => a.time.localeCompare(b.time))

  const nowThreshold = '14:18'
  const nowInsertIndex = dayBlocks.findIndex((b) => b.time > nowThreshold)
  const focusBlocks = dayBlocks.filter((block) => block.category !== 'prayer')
  const plannedFocusBlocks = focusBlocks.filter((block) => getBlockStatus(block) === 'planned')
  const completedFocusBlocks = focusBlocks.filter(
    (block) => getBlockStatus(block) === 'completed'
  )
  const plannedMinutes = plannedFocusBlocks.reduce(
    (total, block) => total + getBlockDurationMinutes(block),
    0
  )
  const completedMinutes = completedFocusBlocks.reduce(
    (total, block) => total + getBlockDurationMinutes(block),
    0
  )
  const topPriorities = plannedFocusBlocks.slice(0, 3)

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


  const handleSaveReschedule = (e: React.FormEvent, blockId: string) => {
    e.preventDefault()
    if (!editingTime) return
    onRescheduleBlock(blockId, editingTime)
    setEditingBlockId(null)
  }

  return (
    <div className="screen-scroll">
      <div className="container-lg px-0">
        <header className="screen-header schedule-header">
          <div>
            <p className="schedule-hijri-date">
              Hijri · {formatHijriDate(activeDay.key)}
            </p>
            <h1 className="screen-title">Today&apos;s schedule</h1>
          </div>

          <div className="schedule-toolbar">
            {!useBrowserCalendar && (googleCalendarConnected ? (
              <>
                <span className="schedule-calendar-connected" title={googleCalendarEmail ?? undefined}>
                  <CalendarDays size={14} />
                  <span>Google connected</span>
                </span>
                <button
                  type="button"
                  className="schedule-chip-btn"
                  onClick={onSyncGoogleCalendar}
                  disabled={googleCalendarSyncing}
                  title="Sync this day to Google Calendar with 10-minute reminders"
                >
                  <RefreshCw size={14} className={googleCalendarSyncing ? 'calendar-spinning' : ''} />
                  <span>{googleCalendarSyncing ? 'Syncing' : 'Sync day'}</span>
                </button>
                <button
                  type="button"
                  className="schedule-chip-btn schedule-calendar-disconnect"
                  onClick={onDisconnectGoogleCalendar}
                  title="Disconnect this Google account from DeenFlow"
                >
                  <Unlink size={13} />
                  <span>Disconnect</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="schedule-chip-btn"
                onClick={onConnectGoogleCalendar}
                title="Connect your own Google Calendar"
              >
                <Link2 size={14} />
                <span>{googleCalendarConfigured ? 'Connect Google' : 'Setup required'}</span>
              </button>
            ))}
            {useBrowserCalendar && <button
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
            </button>}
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
              onClick={onRebalance}
              disabled={plannedFocusBlocks.length === 0}
              title={
                plannedFocusBlocks.length === 0
                  ? 'No unfinished focus blocks to rebalance'
                  : 'Ask AI to rebalance unfinished focus blocks'
              }
            >
              <IslamicAgentIcon size={15} strokeWidth={1.85} />
              <span>Rebalance</span>
            </button>
          </div>
        </header>

        <div className={`schedule-calendar-hint ${googleCalendarConnected ? 'connected' : ''}`}>
          {useBrowserCalendar ? (gcalConnected ? 'Google Calendar auto-sync is active.' : 'Connect Google Calendar for automatic sync and reminders.') : googleCalendarConnected
            ? `New and moved blocks sync to ${googleCalendarEmail || 'Google Calendar'} with 10-minute reminders. Use Sync day for existing blocks.`
            : googleCalendarSetupMessage ||
              (!googleCalendarConfigured
                ? 'Google Calendar needs app credentials before you can connect.'
                : 'Connect your Google Calendar to add schedule blocks with reminders.')}
        </div>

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
                aria-label={`${day.dow} ${day.dateNum}, ${formatHijriDate(day.key)}`}
                title={formatHijriDate(day.key)}
              >
                <span className="day-hijri" aria-hidden="true">
                  {formatHijriDate(day.key, 'short')}
                </span>
                <span className="day-dow">{day.dow}</span>
                <span className="day-num">{day.dateNum}</span>
              </button>
            )
          })}
        </div>

        {useBrowserCalendar && setupOpen && (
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

        <section className="schedule-productivity-summary" aria-label="Daily productivity summary">
          <div className="schedule-productivity-metrics">
            <div className="schedule-productivity-metric">
              <span>Focus planned</span>
              <strong>{formatDuration(plannedMinutes)}</strong>
            </div>
            <div className="schedule-productivity-metric">
              <span>Focus completed</span>
              <strong>{formatDuration(completedMinutes)}</strong>
            </div>
            <div className="schedule-productivity-metric">
              <span>Blocks complete</span>
              <strong>
                {completedFocusBlocks.length}/{focusBlocks.length}
              </strong>
            </div>
          </div>
          <div className="schedule-priority-list">
            <span className="schedule-priority-label">Top priorities</span>
            {topPriorities.length ? (
              <div className="schedule-priority-items">
                {topPriorities.map((block) => (
                  <span key={block.id} className="schedule-priority-item">
                    {block.title}
                  </span>
                ))}
              </div>
            ) : (
              <span className="schedule-priority-empty">All focus blocks are cleared.</span>
            )}
          </div>
        </section>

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
              const isNext = idx === nowInsertIndex
              const status = getBlockStatus(block)
              const statusLabel =
                block.category === 'prayer'
                  ? isNext
                    ? 'Up next'
                    : 'Prayer anchor'
                  : status === 'completed'
                    ? 'Completed'
                    : status === 'skipped'
                      ? 'Skipped'
                      : 'Planned'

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
                    <div
                      className={`timeline-card ${block.category === 'prayer' ? 'prayer-anchor' : ''} ${status !== 'planned' ? `schedule-${status}` : ''}`}
                    >
                      <span className={`timeline-bar ${block.category}`} />
                      <div className="timeline-card-body">
                        <div className="timeline-title">{block.title}</div>
                        <div className="timeline-sub">{block.subtitle}</div>
                      </div>
                      {block.category === 'prayer' ? (
                        <span className={`timeline-status-pill ${isNext ? 'next' : 'fixed'}`}>
                          {statusLabel}
                        </span>
                      ) : (
                        <div className="schedule-block-actions">
                          <span className={`timeline-status-pill ${status}`}>
                            {statusLabel}
                          </span>
                          {status === 'planned' ? (
                            <>
                              <button
                                type="button"
                                className="schedule-action-btn complete"
                                onClick={() => onSetBlockStatus(block.id, 'completed')}
                              >
                                Done
                              </button>
                              <button
                                type="button"
                                className="schedule-action-btn"
                                onClick={() => onSetBlockStatus(block.id, 'skipped')}
                              >
                                Skip
                              </button>
                              <button
                                type="button"
                                className="schedule-action-btn"
                                onClick={() => {
                                  setEditingBlockId(block.id)
                                  setEditingTime(block.time)
                                }}
                              >
                                Move
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="schedule-action-btn"
                              onClick={() => onSetBlockStatus(block.id, 'planned')}
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      )}
                      {editingBlockId === block.id && block.category !== 'prayer' && (
                        <form
                          className="schedule-reschedule-form"
                          onSubmit={(e) => handleSaveReschedule(e, block.id)}
                        >
                          <label htmlFor={`reschedule-${block.id}`}>New time</label>
                          <input
                            id={`reschedule-${block.id}`}
                            type="time"
                            value={editingTime}
                            onChange={(e) => setEditingTime(e.target.value)}
                            required
                          />
                          <button type="submit" className="schedule-action-btn complete">
                            Save
                          </button>
                          <button
                            type="button"
                            className="schedule-action-btn"
                            onClick={() => setEditingBlockId(null)}
                          >
                            Cancel
                          </button>
                        </form>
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
