import React from 'react'
import { Check } from 'lucide-react'
import { QuranReflection, ReflectionTopic } from '../types'

interface ReflectScreenProps {
  reflections: QuranReflection[]
  activeTopic: ReflectionTopic
  onSelectTopic: (topic: ReflectionTopic) => void
  addedTopics: ReflectionTopic[]
  onAddGoalToDay: (reflection: QuranReflection) => void
}

export const ReflectScreen: React.FC<ReflectScreenProps> = ({
  reflections,
  activeTopic,
  onSelectTopic,
  addedTopics,
  onAddGoalToDay,
}) => {
  const current =
    reflections.find((r) => r.topic === activeTopic) ?? reflections[1]
  const isAdded = addedTopics.includes(current.topic)

  return (
    <div className="screen-scroll">
      <div className="container-xl px-0">
        <header className="screen-header" style={{ marginBottom: 16 }}>
          <div>
            <h1 className="screen-title">Qur&apos;an &amp; reflections</h1>
            <p className="screen-eyebrow" style={{ marginTop: 4, marginBottom: 0 }}>
              Turn timeless guidance into daily goals
            </p>
          </div>
        </header>

        <div className="topic-pills" role="tablist" aria-label="Reflection topics">
          {reflections.map((item) => {
            const isActive = item.topic === activeTopic
            return (
              <button
                key={item.topic}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`topic-pill ${isActive ? 'active' : ''}`}
                onClick={() => onSelectTopic(item.topic)}
              >
                {item.topic}
              </button>
            )
          })}
        </div>

        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-6">
            <article className="verse-card mb-0">
              <p className="verse-ref">{current.reference}</p>
              <blockquote className="verse-quote">{current.meaning}</blockquote>
              <p className="verse-note">{current.disclaimer}</p>
            </article>
          </div>

          <div className="col-12 col-lg-6">
            <section className="reflection-block">
              <h2 className="reflection-heading">Reflection</h2>
              <p className="reflection-copy">{current.reflection}</p>
            </section>

            <section className="suggested-goal-card">
              <span className="suggested-label">Suggested daily goal</span>
              <p className="suggested-text">{current.suggestedGoal}</p>
              <button
                type="button"
                className="btn-lime-full"
                style={{ height: 48, marginTop: 4 }}
                onClick={() => onAddGoalToDay(current)}
                disabled={isAdded}
              >
                {isAdded ? (
                  <>
                    <Check size={17} strokeWidth={2.8} />
                    Added to your day
                  </>
                ) : (
                  'Add to my day'
                )}
              </button>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
