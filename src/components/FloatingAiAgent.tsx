import React, { useEffect, useRef, useState } from 'react'
import { ArrowUp, Check, X } from 'lucide-react'
import { CompanionChatIcon } from './DeenflowIcons'
import { DeenflowMark } from './DeenflowLogo'
import { AiPlanItem, ChatMessage } from '../types'

interface FloatingAiAgentProps {
  containerRef: React.RefObject<HTMLElement | null>
  isOpen: boolean
  isLoading?: boolean
  onOpen: () => void
  onClose: () => void
  messages: ChatMessage[]
  onSendMessage: (text: string) => void
  onAddPlanToSchedule: (messageId: string, plan: AiPlanItem[]) => void
  onMakeLighter: (messageId: string) => void
}

const FAB_SIZE = 52
const EDGE_PAD = 16
const TOP_SAFE = 52
const BOTTOM_SAFE = 88

const QUICK_PROMPTS = [
  'Plan around Fajr & exams',
  'Light Quran routine',
  'Deep work around salah',
]

export const FloatingAiAgent: React.FC<FloatingAiAgentProps> = ({
  containerRef,
  isOpen,
  isLoading = false,
  onOpen,
  onClose,
  messages,
  onSendMessage,
  onAddPlanToSchedule,
  onMakeLighter,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [input, setInput] = useState('')

  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  } | null>(null)

  const threadEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleResize = () => {
      const container = containerRef.current
      if (!container || !pos) return
      const rect = container.getBoundingClientRect()
      const maxX = Math.max(EDGE_PAD, rect.width - FAB_SIZE - EDGE_PAD)
      const maxY = Math.max(TOP_SAFE, rect.height - FAB_SIZE - BOTTOM_SAFE)
      setPos((prev) =>
        prev
          ? {
              x: Math.min(Math.max(EDGE_PAD, prev.x), maxX),
              y: Math.min(Math.max(TOP_SAFE, prev.y), maxY),
            }
          : null
      )
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [containerRef, pos])

  useEffect(() => {
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages.length, isLoading])

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const container = containerRef.current
    if (!container) return
    const rect = container.getBoundingClientRect()
    const currentX = pos ? pos.x : rect.width - FAB_SIZE - EDGE_PAD
    const currentY = pos ? pos.y : rect.height - FAB_SIZE - BOTTOM_SAFE

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: currentX,
      originY: currentY,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    const container = containerRef.current
    if (!drag || drag.pointerId !== e.pointerId || !container) return

    const dx = e.clientX - drag.startX
    const dy = e.clientY - drag.startY

    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true
      setIsDragging(true)
    }

    if (drag.moved) {
      const rect = container.getBoundingClientRect()
      const maxX = Math.max(EDGE_PAD, rect.width - FAB_SIZE - EDGE_PAD)
      const maxY = Math.max(TOP_SAFE, rect.height - FAB_SIZE - BOTTOM_SAFE)
      const nextX = Math.min(Math.max(EDGE_PAD, drag.originX + dx), maxX)
      const nextY = Math.min(Math.max(TOP_SAFE, drag.originY + dy), maxY)
      setPos({ x: nextX, y: nextY })
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    const wasMoved = drag.moved
    dragRef.current = null
    setIsDragging(false)

    if (!wasMoved) {
      onOpen()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isLoading) return
    onSendMessage(trimmed)
    setInput('')
  }

  const fabStyle: React.CSSProperties = pos
    ? { left: pos.x, top: pos.y, right: 'auto', bottom: 'auto' }
    : { right: EDGE_PAD, bottom: BOTTOM_SAFE }

  const canSend = Boolean(input.trim()) && !isLoading

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          className={`ai-fab ios-fab ${isDragging ? 'dragging' : ''}`}
          style={fabStyle}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Open DeenFlow AI side agent (drag to move)"
          title="DeenFlow AI — tap to open, drag to move"
        >
          <CompanionChatIcon size={22} strokeWidth={2} />
        </button>
      )}

      {isOpen && (
        <div
          className="agent-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="DeenFlow AI side agent"
        >
          <div className="agent-backdrop" onClick={onClose} />
          <aside className="agent-drawer ios-sheet">
            <div className="ios-grabber-row" aria-hidden="true">
              <span className="ios-grabber" />
            </div>

            <header className="agent-drawer-header ios-header">
              <div className="agent-drawer-brand">
                <div className="ios-avatar-wrap" aria-hidden="true">
                  <DeenflowMark size={22} />
                </div>
                <div>
                  <h2 className="ai-title ios-title">DeenFlow AI</h2>
                  <p className="ai-sub ios-subtitle">
                    {isLoading ? 'Thinking…' : 'Active now · Planning companion'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="agent-close-btn ios-close-btn"
                onClick={onClose}
                aria-label="Close DeenFlow AI"
              >
                <X size={16} strokeWidth={2.4} />
              </button>
            </header>

            <div className="agent-drawer-body ios-thread-body">
              <div className="ios-day-stamp">Today</div>

              <div className="chat-thread">
                {messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="bubble-user ios-bubble-user">
                        {msg.text}
                      </div>
                    )
                  }

                  return (
                    <div key={msg.id} className="bubble-ai-wrap ios-msg-in">
                      <div className="bubble-ai ios-bubble-ai">
                        <p className="bubble-ai-text">{msg.text}</p>
                        {msg.plan && msg.plan.length > 0 && (
                          <div className="plan-rows">
                            {msg.plan.map((item) => (
                              <div key={item.id} className="plan-row ios-plan-row">
                                <span className="plan-dot" />
                                <span className="plan-slot">{item.slot}</span>
                                <span className="plan-task">{item.task}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {msg.notice && (
                          <p className="bubble-ai-notice">{msg.notice}</p>
                        )}
                      </div>

                      {msg.plan && msg.plan.length > 0 && (
                        <div className="ai-actions">
                          <button
                            type="button"
                            className={`btn-pill-lime ios-action-primary ${msg.addedToSchedule ? 'added' : ''}`}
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
                              className="btn-pill-outline ios-action-secondary"
                              onClick={() => onMakeLighter(msg.id)}
                              disabled={isLoading}
                            >
                              Make it lighter
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}

                {isLoading && (
                  <div className="bubble-ai-wrap ios-msg-in" aria-live="polite">
                    <div className="ios-typing-bubble" aria-label="DeenFlow AI is typing">
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                )}
                <div ref={threadEndRef} />
              </div>
            </div>

            <div className="agent-drawer-footer ios-footer">
              <div className="ios-quick-chips" role="group" aria-label="Quick prompts">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="ios-quick-chip"
                    disabled={isLoading}
                    onClick={() => onSendMessage(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form className="ai-composer ios-composer" onSubmit={handleSubmit}>
                <input
                  type="text"
                  className="ai-input"
                  placeholder="Message DeenFlow AI…"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isLoading}
                  aria-label="Message DeenFlow AI"
                />
                <button
                  type="submit"
                  className={`ios-send-btn ${canSend ? 'ready' : ''}`}
                  disabled={!canSend}
                  aria-label="Send message"
                >
                  <ArrowUp size={17} strokeWidth={2.7} />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
