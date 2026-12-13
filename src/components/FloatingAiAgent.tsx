import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  Check,
  Globe,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { IslamicAgentIcon } from './DeenflowIcons'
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

type AgentLangCode = 'en' | 'ar' | 'fr' | 'ur' | 'tr' | 'ms'

interface LangConfig {
  code: AgentLangCode
  label: string
  nativeName: string
  bcp47: string
  rtl?: boolean
  subtitle: string
  placeholder: string
  thinking: string
  listening: string
  addToSchedule: string
  addedToSchedule: string
  makeLighter: string
  quickPrompts: string[]
}

const LANGUAGES: LangConfig[] = [
  {
    code: 'en',
    label: 'EN',
    nativeName: 'English',
    bcp47: 'en-US',
    subtitle: 'Islamic Planning Companion',
    placeholder: 'Ask the agent…',
    thinking: 'Thinking…',
    listening: 'Listening… speak now',
    addToSchedule: 'Add to schedule',
    addedToSchedule: 'Added to schedule',
    makeLighter: 'Make it lighter',
    quickPrompts: [
      'Plan around Fajr & exams',
      'Light Quran routine',
      'Deep work around salah',
    ],
  },
  {
    code: 'ar',
    label: 'AR',
    nativeName: 'العربية',
    bcp47: 'ar-SA',
    rtl: true,
    subtitle: 'مساعد التخطيط الإيماني',
    placeholder: 'اسأل المساعد…',
    thinking: 'جارٍ التفكير…',
    listening: 'جارٍ الاستماع… تحدّث الآن',
    addToSchedule: 'أضف إلى الجدول',
    addedToSchedule: 'تمت الإضافة للجدول',
    makeLighter: 'اجعل الخطة أخف',
    quickPrompts: [
      'رتّب يومي حول صلاة الفجر والدراسة',
      'ورد قرآني خفيف وثابت',
      'جلسات تركيز بين الصلوات',
    ],
  },
  {
    code: 'fr',
    label: 'FR',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    subtitle: 'Compagnon de planification',
    placeholder: 'Demander à l’agent…',
    thinking: 'Réflexion…',
    listening: 'Écoute en cours…',
    addToSchedule: 'Ajouter au planning',
    addedToSchedule: 'Ajouté au planning',
    makeLighter: 'Alléger le plan',
    quickPrompts: [
      'Planifier autour du Fajr et examens',
      'Routine Coran légère',
      'Travail profond entre les prières',
    ],
  },
  {
    code: 'ur',
    label: 'UR',
    nativeName: 'اردو',
    bcp47: 'ur-PK',
    rtl: true,
    subtitle: 'اسلامی منصوبہ بندی معاون',
    placeholder: 'ایجنٹ سے پوچھیں…',
    thinking: 'سوچ رہا ہے…',
    listening: 'سن رہا ہے… اب بولیں',
    addToSchedule: 'شیڈول میں شامل کریں',
    addedToSchedule: 'شیڈول میں شامل ہو گیا',
    makeLighter: 'ہلکا پلان بنائیں',
    quickPrompts: [
      'فجر اور امتحانات کے گرد دن ترتیب دیں',
      'قرآن کا ہلکا معمول',
      'نمازوں کے درمیان فوکس ورک',
    ],
  },
  {
    code: 'tr',
    label: 'TR',
    nativeName: 'Türkçe',
    bcp47: 'tr-TR',
    subtitle: 'İslami Planlama Asistanı',
    placeholder: 'Asistana sor…',
    thinking: 'Düşünüyor…',
    listening: 'Dinliyor… şimdi konuşun',
    addToSchedule: 'Programa ekle',
    addedToSchedule: 'Programa eklendi',
    makeLighter: 'Daha hafif yap',
    quickPrompts: [
      'Sabah namazı ve sınav planı',
      'Hafif Kur’an rutini',
      'Namaz vakitlerine göre derin çalışma',
    ],
  },
  {
    code: 'ms',
    label: 'MS',
    nativeName: 'Melayu',
    bcp47: 'ms-MY',
    subtitle: 'Rakan Perancang Islami',
    placeholder: 'Tanya ejen…',
    thinking: 'Sedang berfikir…',
    listening: 'Mendengar… sila bercakap',
    addToSchedule: 'Tambah ke jadual',
    addedToSchedule: 'Ditambah ke jadual',
    makeLighter: 'Ringankan pelan',
    quickPrompts: [
      'Rancang sekitar Subuh & peperiksaan',
      'Rutin Al-Quran ringkas',
      'Kerja fokus antara waktu solat',
    ],
  },
]

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: { transcript: string }
    }
  }
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

const FAB_SIZE = 54
const EDGE_PAD = 16
const TOP_SAFE = 52
const BOTTOM_SAFE = 88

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
  const [langCode, setLangCode] = useState<AgentLangCode>('en')
  const [voiceReplyOn, setVoiceReplyOn] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [voiceNote, setVoiceNote] = useState<string | null>(null)
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null)

  const lang = LANGUAGES.find((l) => l.code === langCode) ?? LANGUAGES[0]

  const dragRef = useRef<{
    pointerId: number
    startX: number
    startY: number
    originX: number
    originY: number
    moved: boolean
  } | null>(null)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const threadEndRef = useRef<HTMLDivElement>(null)
  const lastSpokenRef = useRef<string | null>(null)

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

  // Auto-speak latest assistant message when Voice Reply is enabled
  useEffect(() => {
    if (!voiceReplyOn || !isOpen || isLoading) return
    const latest = messages[messages.length - 1]
    if (!latest || latest.role !== 'assistant' || latest.id === lastSpokenRef.current) return
    lastSpokenRef.current = latest.id
    speakText(latest.id, latest.text, lang.bcp47)
  }, [messages, voiceReplyOn, isOpen, isLoading, lang.bcp47])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  const speakText = (msgId: string, text: string, bcp47: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel()
      setSpeakingMsgId(null)
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = bcp47
    utter.rate = 0.96
    utter.onstart = () => setSpeakingMsgId(msgId)
    utter.onend = () => setSpeakingMsgId(null)
    utter.onerror = () => setSpeakingMsgId(null)
    window.speechSynthesis.speak(utter)
  }

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!Ctor) {
      setVoiceNote('Voice dictation is not supported in this browser — type below or use Chrome/Edge.')
      window.setTimeout(() => setVoiceNote(null), 3200)
      return
    }

    try {
      const rec = new Ctor()
      rec.lang = lang.bcp47
      rec.interimResults = false
      rec.continuous = false
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim()
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript))
        }
      }
      rec.onerror = () => {
        setIsListening(false)
        setVoiceNote('Could not capture audio — check microphone permissions.')
        window.setTimeout(() => setVoiceNote(null), 2800)
      }
      rec.onend = () => {
        setIsListening(false)
      }
      recognitionRef.current = rec
      setVoiceNote(null)
      setIsListening(true)
      rec.start()
    } catch {
      setIsListening(false)
    }
  }

  const dispatchPrompt = (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || isLoading) return
    const payload =
      lang.code === 'en'
        ? trimmed
        : `${trimmed} [Respond in ${lang.nativeName}]`
    onSendMessage(payload)
  }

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
    if (!input.trim() || isLoading) return
    dispatchPrompt(input)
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
          className={`ai-fab islamic-fab d-lg-none ${isDragging ? 'dragging' : ''}`}
          style={fabStyle}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label="Open Deen AI companion (drag to move)"
          title="Deen AI — tap to open, drag to move"
        >
          <IslamicAgentIcon size={20} strokeWidth={1.9} />
          <span className="ai-fab-label">Deen AI</span>
        </button>
      )}

      {isOpen && (
        <div
          className="agent-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="DeenFlow AI companion"
        >
          <div className="agent-backdrop" onClick={onClose} />
          <aside
            className="agent-drawer editorial-sheet"
            dir={lang.rtl ? 'rtl' : 'ltr'}
          >
            {/* Sleek Editorial Header with Islamic Emblem, Language Switcher & Voice Toggle */}
            <header className="editorial-header">
              <div className="agent-drawer-brand">
                <div className="islamic-emblem-orb" aria-hidden="true">
                  <IslamicAgentIcon size={19} strokeWidth={1.8} />
                </div>
                <div>
                  <h2 className="editorial-title">Deen AI</h2>
                  <p className="editorial-sub">{lang.subtitle}</p>
                </div>
              </div>

              <div className="editorial-header-actions">
                <label className="lang-select-pill" title="Chat & Voice language">
                  <Globe size={12} strokeWidth={2.2} aria-hidden="true" />
                  <select
                    value={langCode}
                    onChange={(e) => setLangCode(e.target.value as AgentLangCode)}
                    aria-label="Select agent language"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} · {l.nativeName}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  className={`editorial-icon-btn ${voiceReplyOn ? 'active' : ''}`}
                  onClick={() => {
                    if (voiceReplyOn) {
                      window.speechSynthesis?.cancel()
                      setSpeakingMsgId(null)
                    }
                    setVoiceReplyOn((v) => !v)
                  }}
                  aria-label={voiceReplyOn ? 'Mute voice replies' : 'Enable voice replies'}
                  title={voiceReplyOn ? 'Voice replies on' : 'Voice replies off'}
                >
                  {voiceReplyOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>

                <button
                  type="button"
                  className="editorial-icon-btn"
                  onClick={onClose}
                  aria-label="Close DeenFlow AI"
                >
                  <X size={16} strokeWidth={2.2} />
                </button>
              </div>
            </header>

            {/* Minimalist Editorial Thread */}
            <div className="agent-drawer-body editorial-thread-body">
              <div className="chat-thread editorial-thread">
                {messages.map((msg) => {
                  const displayText = msg.text.replace(/\s*\[Respond in [^\]]+\]$/, '')
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="editorial-user-bubble ios-msg-in">
                        {displayText}
                      </div>
                    )
                  }

                  const isSpeaking = speakingMsgId === msg.id

                  return (
                    <div key={msg.id} className="editorial-ai-row ios-msg-in">
                      <span className="islamic-emblem-mini" aria-hidden="true">
                        <IslamicAgentIcon size={14} strokeWidth={1.85} />
                      </span>

                      <div className="editorial-ai-content">
                        <p className="editorial-ai-text">{displayText}</p>

                        {msg.plan && msg.plan.length > 0 && (
                          <div className="plan-rows" style={{ marginTop: 10 }}>
                            {msg.plan.map((item) => (
                              <div key={item.id} className="plan-row editorial-plan-row">
                                <span className="plan-dot" />
                                <span className="plan-slot">{item.slot}</span>
                                <span className="plan-task">{item.task}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {msg.notice && (
                          <p className="bubble-ai-notice" style={{ marginTop: 8 }}>
                            {msg.notice}
                          </p>
                        )}

                        <div className="editorial-msg-tools">
                          <button
                            type="button"
                            className={`editorial-speak-btn ${isSpeaking ? 'speaking' : ''}`}
                            onClick={() => speakText(msg.id, displayText, lang.bcp47)}
                            aria-label={isSpeaking ? 'Stop reading aloud' : 'Listen to reply'}
                          >
                            {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
                            <span>{isSpeaking ? 'Stop' : 'Listen'}</span>
                          </button>

                          {msg.plan && msg.plan.length > 0 && (
                            <>
                              <button
                                type="button"
                                className={`btn-pill-lime editorial-pill-btn ${msg.addedToSchedule ? 'added' : ''}`}
                                onClick={() => onAddPlanToSchedule(msg.id, msg.plan!)}
                                disabled={msg.addedToSchedule}
                              >
                                {msg.addedToSchedule ? (
                                  <>
                                    <Check size={13} strokeWidth={3} />
                                    {lang.addedToSchedule}
                                  </>
                                ) : (
                                  msg.rebalancesBlockIds?.length
                                    ? 'Apply rebalanced times'
                                    : lang.addToSchedule
                                )}
                              </button>

                              {!msg.isLighterVersion && (
                                <button
                                  type="button"
                                  className="btn-pill-outline editorial-pill-btn"
                                  onClick={() => onMakeLighter(msg.id)}
                                  disabled={isLoading}
                                >
                                  <RotateCcw size={12} />
                                  {lang.makeLighter}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}

                {isLoading && (
                  <div className="editorial-ai-row ios-msg-in" aria-live="polite">
                    <span className="islamic-emblem-mini thinking-orb" aria-hidden="true">
                      <IslamicAgentIcon size={14} strokeWidth={1.85} />
                    </span>
                    <span className="editorial-thinking-text">{lang.thinking}</span>
                  </div>
                )}
                <div ref={threadEndRef} />
              </div>
            </div>

            {/* Footer: Quick Prompts + Editorial Composer with Voice Mic & Send */}
            <div className="agent-drawer-footer editorial-footer">
              {voiceNote && <div className="voice-status-note">{voiceNote}</div>}

              <div className="ios-quick-chips" role="group" aria-label="Quick prompts">
                {lang.quickPrompts.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="ios-quick-chip"
                    disabled={isLoading}
                    onClick={() => dispatchPrompt(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form className="editorial-composer" onSubmit={handleSubmit}>
                <input
                  type="text"
                  className="ai-input"
                  placeholder={isListening ? lang.listening : lang.placeholder}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isLoading}
                  aria-label="Message DeenFlow AI"
                />

                <button
                  type="button"
                  className={`editorial-mic-btn ${isListening ? 'listening' : ''}`}
                  onClick={toggleVoiceInput}
                  disabled={isLoading}
                  aria-label={isListening ? 'Stop voice input' : 'Speak message'}
                  title={isListening ? 'Stop listening' : `Voice input (${lang.nativeName})`}
                >
                  {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                </button>

                <button
                  type="submit"
                  className={`editorial-send-btn ${canSend ? 'ready' : ''}`}
                  disabled={!canSend}
                  aria-label="Send message"
                >
                  <ArrowUp size={16} strokeWidth={2.5} />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
