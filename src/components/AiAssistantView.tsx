import React, { useState } from 'react';
import { Check, Clock, Plus, Send, Sparkles, WandSparkles } from 'lucide-react';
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
  const [lighterMessages, setLighterMessages] = useState<Record<string, boolean>>({});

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

  const makeLighter = (messageId: string) => {
    if (lighterMessages[messageId]) return;
    setMessages((prev) => prev.map((message) => message.id !== messageId ? message : {
      ...message,
      text: 'Let’s keep this gentle. Start with these two manageable steps, then leave room to rest and reset:',
      suggestedTasks: message.suggestedTasks?.slice(0, 2).map((task) => ({ ...task, durationMins: Math.min(task.durationMins, 25) })),
      encouragement: 'A small step done with presence is enough for today.',
    }));
    setLighterMessages((prev) => ({ ...prev, [messageId]: true }));
  };

  return (
    <>
      <header className="ai-heading">
        <div className="ai-mark"><Sparkles size={19} /></div>
        <div><h1>DeenFlow AI</h1><p>Your planning companion</p></div>
      </header>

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
                    <div key={key} className="ai-suggested-block">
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

                <div className="ai-plan-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => handleAddAll(msg.id, msg.suggestedTasks!)}
                  >
                    <Plus size={15} /> Add to schedule
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => makeLighter(msg.id)}
                    disabled={Boolean(lighterMessages[msg.id])}
                  >
                    <WandSparkles size={14} /> {lighterMessages[msg.id] ? 'Lighter plan ready' : 'Make it lighter'}
                  </button>
                </div>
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
