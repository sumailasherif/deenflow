import React from 'react'
import { DayOption, ScheduleBlock } from '../types'

interface ScheduleScreenProps {
  days: DayOption[]
  selectedDayKey: string
  onSelectDay: (dayKey: string) => void
  blocks: ScheduleBlock[]
}

export const ScheduleScreen: React.FC<ScheduleScreenProps> = ({
  days,
  selectedDayKey,
  onSelectDay,
  blocks,
}) => {
  const activeDay = days.find((d) => d.key === selectedDayKey) ?? days[5]
  const dayBlocks = blocks
    .filter((b) => b.dayKey === selectedDayKey)
    .sort((a, b) => a.time.localeCompare(b.time))

  return (
    <div className="screen-scroll">
      <div className="container-lg px-0">
        <header className="screen-header">
          <div>
            <p className="screen-eyebrow">{activeDay.fullDate}</p>
            <h1 className="screen-title">Today&apos;s schedule</h1>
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
            dayBlocks.map((block) => (
              <div key={block.id} className="timeline-row">
                <span className="timeline-time">{block.time}</span>
                <div className="timeline-card">
                  <span className={`timeline-bar ${block.category}`} />
                  <div>
                    <div className="timeline-title">{block.title}</div>
                    <div className="timeline-sub">{block.subtitle}</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
