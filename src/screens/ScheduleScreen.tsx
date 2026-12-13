import React, { useState } from 'react'
import { Plus } from 'lucide-react'
import { CompanionChatIcon } from '../components/DeenflowIcons'
import { DayOption, ScheduleBlock } from '../types'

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
  onOpenAi: () => void
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  days,
  selectedDayKey,
  onSelectDay,
  blocks,
  onAddBlock,
  onOpenAi,
}) => {
  const [adding, setAdding] = useState(false)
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

  return (
    <div className="screen-scroll">
      <div className="container-lg px-0">
        <header className="screen-header schedule-header">
          <div>
            <p className="schedule-hijri-date">
              Hijri · {formatHijriDate(activeDay.key)}
            </p>
            <p className="screen-eyebrow">{activeDay.fullDate}</p>
            <h1 className="screen-title">Today&apos;s schedule</h1>
          </div>

          <div className="schedule-toolbar">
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
              <CompanionChatIcon size={15} strokeWidth={1.9} />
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
