import React from 'react'
import { Check } from 'lucide-react'
import { DeenflowMark } from '../components/DeenflowLogo'
import { DailyGoal } from '../types'

interface HomeScreenProps {
  userName?: string
  goals: DailyGoal[]
  onToggleGoal: (id: string) => void
  onOpenWelcome: () => void
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  userName,
  goals,
  onToggleGoal,
  onOpenWelcome,
}) => {
  const doneCount = goals.filter((g) => g.done).length
  const totalCount = goals.length
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100)

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header">
          <div>
            <p className="screen-eyebrow">
              {userName ? `Assalamu alaikum, ${userName}` : 'Assalamu alaikum'}
            </p>
            <h1 className="screen-title">Your day, in flow</h1>
          </div>
          <button
            type="button"
            className="header-badge d-md-none"
            onClick={onOpenWelcome}
            title="View welcome screen"
            aria-label="Open welcome screen"
          >
            <DeenflowMark size={26} />
          </button>
        </header>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-5">
            <section className="hero-lime-card mb-0" aria-label="Next prayer">
              <p className="hero-kicker">Next prayer</p>
              <div className="next-prayer-row">
                <div>
                  <div className="next-prayer-name">Asr</div>
                  <div className="next-prayer-in">in 1h 24m</div>
                </div>
                <div className="prayer-time-pill">3:42 PM</div>
              </div>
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
                    <span className={`check-title ${goal.done ? 'done' : ''}`}>
                      {goal.title}
                    </span>
                    <span className="check-time">
                      {goal.done && goal.timeLabel === 'Done' ? 'Done' : goal.timeLabel}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
