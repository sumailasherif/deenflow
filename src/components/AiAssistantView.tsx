import React, { useState } from 'react';
import { Check, Clock, Plus, Send, Sparkles } from 'lucide-react';
import { AiMessage, AiSuggestedTask, FlowTask } from '../types';
import { AI_QUICK_PROMPTS, generateFlowAiResponse } from '../utils/flowAi';

interface AiAssistantViewProps {
  ramadanMode: boolean;
  onAddTasks: (tasks: Omit<FlowTask, 'id' | 'completed'>[]) => void;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({ ramadanMode, onAddTasks }) => {
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Assalamu Alaikum! I’m your DeenFlow AI assistant. Share a study, work, or spiritual goal and I’ll break it into realistic blocks anchored around your prayer times.',
      encouragement: 'Tap a starter prompt below or type your own goal.',
    },
  ]);
  const [input, setInput] = useState('');
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});

  const sendPrompt = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const userMsg: AiMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const reply = generateFlowAiResponse(trimmed, ramadanMode);
    const aiMsg: AiMessage = {
      id: `a-${Date.now() + 1}`,
      role: 'assistant',
      ...reply,
    };

    setMessages((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const handleAddSingle = (msgId: string, idx: number, task: AiSuggestedTask) => {
    const key = `${msgId}-${idx}`;
    if (addedKeys[key]) return;
    onAddTasks([task]);
    setAddedKeys((prev) => ({ ...prev, [key]: true }));
  };

  const handleAddAll = (msgId: string, tasks: AiSuggestedTask[]) => {
    const toAdd: AiSuggestedTask[] = [];
    const nextKeys: Record<string, boolean> = {};
    tasks.forEach((t, idx) => {
      const key = `${msgId}-${idx}`;
      if (!addedKeys[key]) {
        toAdd.push(t);
        nextKeys[key] = true;
      }
    });
    if (toAdd.length === 0) return;
    onAddTasks(toAdd);
    setAddedKeys((prev) => ({ ...prev, ...nextKeys }));
  };

  return (
    <>
      <section className="card-hero">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: '0.74rem',
            fontWeight: 700,
            color: 'var(--df-accent)',
            marginBottom: 6,
          }}
        >
          <Sparkles size={14} /> Flow AI Coach
        </div>
        <h1 style={{ fontSize: '1.22rem', fontWeight: 800, lineHeight: 1.25 }}>
          Break goals into prayer-anchored steps
        </h1>
        <p style={{ fontSize: '0.8rem', color: 'var(--df-text-muted)', marginTop: 5 }}>
          Tell me what you’re working on — exams, career projects, or building a Fajr & Quran habit.
        </p>
      </section>

      {/* Starter Prompt Chips */}
      <div className="chip-row">
        {AI_QUICK_PROMPTS.map((q) => (
          <button key={q} type="button" className="filter-chip" onClick={() => sendPrompt(q)}>
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="chat-stack">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble ${msg.role === 'user' ? 'user' : 'ai'}`}>
            <p>{msg.text}</p>

            {msg.suggestedTasks && msg.suggestedTasks.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {msg.suggestedTasks.map((st, idx) => {
                  const key = `${msg.id}-${idx}`;
                  const isAdded = Boolean(addedKeys[key]);
                  return (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 13,
                        background: 'rgba(2, 35, 26, 0.65)',
                        border: '1px solid var(--df-border)',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--df-text)' }}>
                          {st.title}
                        </div>
                        <div style={{ display: 'flex', gap: 6, marginTop: 5, flexWrap: 'wrap' }}>
                          <span className="badge">After {st.anchor}</span>
                          <span className={`badge badge-${st.category}`}>{st.category}</span>
                          <span className="badge">
                            <Clock size={10} /> {st.durationMins}m
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={isAdded ? 'btn-secondary' : 'btn-primary'}
                        style={{ padding: '7px 11px', fontSize: '0.74rem', flexShrink: 0 }}
                        onClick={() => handleAddSingle(msg.id, idx, st)}
                        disabled={isAdded}
                      >
                        {isAdded ? <Check size={13} /> : <Plus size={13} />}
                        {isAdded ? 'Added' : 'Add'}
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn-primary"
                  style={{ marginTop: 4, width: '100%' }}
                  onClick={() => handleAddAll(msg.id, msg.suggestedTasks!)}
                >
                  <Plus size={15} /> Add All Blocks to Today’s Schedule
                </button>
              </div>
            )}

            {msg.encouragement && (
              <p
                style={{
                  marginTop: 10,
                  fontSize: '0.78rem',
                  color: 'var(--df-accent)',
                  fontStyle: 'italic',
                }}
              >
                {msg.encouragement}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="card"
        style={{
          padding: 10,
          display: 'flex',
          gap: 8,
          alignItems: 'center',
        }}
      >
        <input
          type="text"
          className="input"
          placeholder="e.g. Finish my thesis draft this week..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ border: 'none', background: 'transparent', padding: '8px 10px' }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '10px 14px', flexShrink: 0 }}
          aria-label="Send goal to Flow AI"
        >
          <Send size={16} />
        </button>
      </form>
    </>
  );
};
