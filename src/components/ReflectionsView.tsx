import React, { useState } from 'react';
import { BookHeart, CheckCircle2, Plus, Sparkles } from 'lucide-react';
import { QURAN_REFLECTIONS } from '../data/seedData';
import { FlowTask, QuranReflection, ReflectionTopic, SavedJournalEntry } from '../types';

interface ReflectionsViewProps {
  journalEntries: SavedJournalEntry[];
  onSaveReflectionGoal: (
    reflection: QuranReflection,
    note: string,
    customGoal: string,
    task: Omit<FlowTask, 'id' | 'completed'>
  ) => void;
}

const TOPICS: ReflectionTopic[] = [
  'All',
  'Time Management',
  'Discipline',
  'Patience',
  'Gratitude',
  'Excellence',
  'Trust',
];

export const ReflectionsView: React.FC<ReflectionsViewProps> = ({
  journalEntries,
  onSaveReflectionGoal,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<ReflectionTopic>('All');
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [goalText, setGoalText] = useState('');

  const filtered =
    selectedTopic === 'All'
      ? QURAN_REFLECTIONS
      : QURAN_REFLECTIONS.filter((r) => r.topic === selectedTopic);

  const openReflectDrawer = (item: QuranReflection) => {
    if (activeCardId === item.id) {
      setActiveCardId(null);
      return;
    }
    setActiveCardId(item.id);
    setNoteText('');
    setGoalText(item.suggestedGoal);
  };

  const handleCommitGoal = (item: QuranReflection) => {
    const finalGoal = goalText.trim() || item.suggestedGoal;
    onSaveReflectionGoal(item, noteText.trim(), finalGoal, {
      title: finalGoal,
      anchor: item.suggestedAnchor,
      category: item.suggestedCategory,
      durationMins: 25,
      fromReflection: item.reference,
    });
    setActiveCardId(null);
    setNoteText('');
    setGoalText('');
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
          <BookHeart size={14} /> Quranic Reflections → Action
        </div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.25 }}>
          Turn timeless revelation into daily habits
        </h1>
        <p style={{ fontSize: '0.82rem', color: 'var(--df-text-muted)', marginTop: 6, lineHeight: 1.45 }}>
          Explore authentic Quranic verses on focus, discipline, patience, and gratitude — then convert your reflection into a practical goal on Today’s schedule.
        </p>
      </section>

      {/* Topic Filter Chips */}
      <div className="chip-row" role="tablist" aria-label="Reflection topics">
        {TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            className={`filter-chip ${selectedTopic === topic ? 'active' : ''}`}
            onClick={() => setSelectedTopic(topic)}
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Verse Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {filtered.map((item) => {
          const isOpen = activeCardId === item.id;
          return (
            <article key={item.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="badge badge-spiritual">{item.topic}</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--df-text-muted)', fontWeight: 600 }}>
                  {item.surahName} • {item.reference}
                </span>
              </div>

              <p className="arabic-verse" lang="ar">
                {item.arabic}
              </p>

              <p style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--df-text)' }}>
                “{item.translation}”
              </p>
              <div style={{ fontSize: '0.72rem', color: 'var(--df-text-dim)', marginTop: 4 }}>
                Source: {item.source}
              </div>

              <div
                style={{
                  marginTop: 12,
                  padding: '11px 13px',
                  borderRadius: 14,
                  background: 'rgba(2, 35, 26, 0.55)',
                  border: '1px solid var(--df-border)',
                  fontSize: '0.82rem',
                  color: 'var(--df-text-muted)',
                  lineHeight: 1.45,
                }}
              >
                <strong style={{ color: 'var(--df-accent)' }}>Productivity Lens: </strong>
                {item.insight}
              </div>

              {!isOpen ? (
                <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => openReflectDrawer(item)}
                  >
                    <Sparkles size={15} /> Reflect & Turn into Daily Goal
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: '1px solid var(--df-border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--df-text-muted)' }}>
                    Personal Reflection (optional)
                  </label>
                  <textarea
                    className="textarea"
                    placeholder="How does this ayah speak to your studies, work, or routine today?"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />

                  <label style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--df-text-muted)' }}>
                    Practical Daily Goal (anchored after {item.suggestedAnchor})
                  </label>
                  <input
                    type="text"
                    className="input"
                    value={goalText}
                    onChange={(e) => setGoalText(e.target.value)}
                  />

                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ flex: 1 }}
                      onClick={() => setActiveCardId(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ flex: 1.6 }}
                      onClick={() => handleCommitGoal(item)}
                    >
                      <Plus size={15} /> Add to Today’s Flow
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Saved Reflections Log */}
      {journalEntries.length > 0 && (
        <section className="card">
          <div className="section-header">
            <div>
              <div className="section-title">Your Reflection Goals</div>
              <div className="section-sub">{journalEntries.length} committed from the Quran</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {journalEntries.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: '12px 13px',
                  borderRadius: 14,
                  background: 'rgba(2, 35, 26, 0.5)',
                  border: '1px solid var(--df-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span className="badge badge-spiritual">
                    <CheckCircle2 size={11} /> {entry.reference}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--df-text-dim)' }}>{entry.createdAt}</span>
                </div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--df-text)' }}>
                  {entry.goalTitle}
                </div>
                {entry.note && (
                  <p style={{ fontSize: '0.78rem', color: 'var(--df-text-muted)', marginTop: 4, lineHeight: 1.4 }}>
                    “{entry.note}”
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
};
