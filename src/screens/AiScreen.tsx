import React, { useState, useRef, useEffect } from 'react'
import { Check, Send } from 'lucide-react'
import { DeenflowMark } from '../components/DeenflowLogo'
import { AiPlanItem, ChatMessage } from '../types'

interface AiScreenProps {
  messages: ChatMessage[]
  onSendMessage: (text: string) => void
  onAddPlanToSchedule: (messageId: string, plan: AiPlanItem[]) => void
  onMakeLighter: (messageId: string) => void
}

export const AiScreen: React.FC<AiScreenProps> = ({
  messages,
  onSendMessage,
  onAddPlanToSchedule,
  onMakeLighter,
}) => {
  const [input, setInput] = useState('')
  const threadEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    onSendMessage(trimmed)
    setInput('')
  }

  return (
    <>
      <div className="screen-scroll" style={{ paddingBottom: 8 }}>
        <header className="ai-header">
          <div className="header-badge" aria-hidden="true">
            <DeenflowMark size={26} />
          </div>
          <div>
            <h1 className="ai-title">DeenFlow AI</h1>
            <p className="ai-sub">Your planning companion</p>
          </div>
        </header>

        <div className="chat-thread">
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="bubble-user">
                  {msg.text}
                </div>
              )
            }

            return (
              <div key={msg.id} className="bubble-ai-wrap">
                <div className="bubble-ai">
                  <p className="bubble-ai-text">{msg.text}</p>
                  {msg.plan && msg.plan.length > 0 && (
                    <div className="plan-rows">
                      {msg.plan.map((item) => (
                        <div key={item.id} className="plan-row">
                          <span className="plan-dot" />
                          <span className="plan-slot">{item.slot}</span>
                          <span className="plan-task">{item.task}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.plan && msg.plan.length > 0 && (
                  <div className="ai-actions">
                    <button
                      type="button"
                      className={`btn-pill-lime ${msg.addedToSchedule ? 'added' : ''}`}
                      onClick={() => onAddPlanToSchedule(msg.id, msg.plan!)}
                      disabled={msg.addedToSchedule}
                    >
                      {msg.addedToSchedule ? (
                        <>
                          <Check size={14} strokeWidth={3} />
                          Added to schedule
                        </>
                      ) : (
                        'Add to schedule'
                      )}
                    </button>

                    {!msg.isLighterVersion && (
                      <button
                        type="button"
                        className="btn-pill-outline"
                        onClick={() => onMakeLighter(msg.id)}
                      >
                        Make it lighter
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
          <div ref={threadEndRef} />
        </div>
      </div>

      <div className="ai-composer-wrap">
        <form className="ai-composer" onSubmit={handleSubmit}>
          <input
            type="text"
            className="ai-input"
            placeholder="Ask DeenFlow AI..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Ask DeenFlow AI"
          />
          <button type="submit" className="ai-send-btn" aria-label="Send message">
            <Send size={17} strokeWidth={2.2} />
          </button>
        </form>
      </div>
    </>
  )
}
