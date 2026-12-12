import React, { useMemo, useState } from 'react';
import { BookHeart, CheckCircle2, ChevronDown, Plus } from 'lucide-react';
import { QURAN_REFLECTIONS } from '../data/seedData';
import { FlowTask, QuranReflection, SavedJournalEntry } from '../types';

interface ReflectionsViewProps {
  journalEntries: SavedJournalEntry[];
  onSaveReflectionGoal: (
    reflection: QuranReflection,
    note: string,
    customGoal: string,
    task: Omit<FlowTask, 'id' | 'completed'>
  ) => void;
}

const TOPICS = [
  { label: 'Discipline', topic: 'Discipline' },
  { label: 'Patience', topic: 'Patience' },
  { label: 'Gratitude', topic: 'Gratitude' },
  { label: 'Time', topic: 'Time Management' },
] as const;

export const ReflectionsView: React.FC<ReflectionsViewProps> = ({ journalEntries, onSaveReflectionGoal }) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('Patience');
  const [noteText, setNoteText] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const reflection = useMemo(
    () => QURAN_REFLECTIONS.find((item) => item.topic === selectedTopic) ?? QURAN_REFLECTIONS[0],
    [selectedTopic]
  );

  const addGoal = () => {
    onSaveReflectionGoal(reflection, noteText.trim(), reflection.suggestedGoal, {
      title: reflection.suggestedGoal,
      anchor: reflection.suggestedAnchor,
      category: reflection.suggestedCategory,
      durationMins: 25,
      fromReflection: reflection.reference,
    });
    setNoteText('');
    setShowNote(false);
  };

  return (
    <>
      <header className="screen-heading reflection-heading">
        <h1>Quranic reflections</h1>
        <p>Turn timeless guidance into daily goals</p>
      </header>

      <div className="reflection-topics" role="tablist" aria-label="Reflection topics">
        {TOPICS.map(({ label, topic }) => (
          <button key={label} type="button" role="tab" aria-selected={selectedTopic === topic}
            className={`reflection-topic ${selectedTopic === topic ? 'active' : ''}`} onClick={() => setSelectedTopic(topic)}>
            {label}
          </button>
        ))}
      </div>

      <article className="reflection-feature" aria-live="polite">
        <div className="reflection-reference">{reflection.surahName} · {reflection.reference}</div>
        <blockquote>{reflection.translation}</blockquote>
        <p className="reflection-source">Meaning from {reflection.source} · Read alongside trusted tafsir</p>
      </article>

      <section className="reflection-insight">
        <h2>Reflection</h2>
        <p>{reflection.insight}</p>
      </section>

      <section className="suggested-goal">
        <div className="suggested-label">Suggested daily goal</div>
        <p>{reflection.suggestedGoal}</p>
        <div className="suggested-meta">After {reflection.suggestedAnchor} <span aria-hidden="true">·</span> 25 minutes</div>
        {showNote && (
          <div className="reflection-note-field">
            <label htmlFor="reflection-note">A note for your journal (optional)</label>
            <textarea id="reflection-note" className="textarea" placeholder="What would you like to carry into today?" value={noteText} onChange={(event) => setNoteText(event.target.value)} />
          </div>
        )}
        <div className="suggested-actions">
          <button type="button" className="btn-primary" onClick={addGoal}><Plus size={17} /> Add to my day</button>
          <button type="button" className="reflection-note-toggle" aria-expanded={showNote} onClick={() => setShowNote((value) => !value)}>
            {showNote ? 'Close note' : 'Add a personal note'}
          </button>
        </div>
      </section>

      <section className="reflection-journal">
        <button type="button" className="journal-toggle" aria-expanded={showJournal} onClick={() => setShowJournal((value) => !value)}>
          <span><BookHeart size={17} /> Your journal <span className="journal-count">{journalEntries.length}</span></span>
          <ChevronDown size={17} className={showJournal ? 'rotated' : ''} />
        </button>
        {showJournal && (
          <div className="journal-list">
            {journalEntries.length ? journalEntries.map((entry) => (
              <article className="journal-entry" key={entry.id}>
                <div className="journal-entry-top"><span><CheckCircle2 size={13} /> {entry.reference}</span><time>{entry.createdAt}</time></div>
                <p>{entry.goalTitle}</p>
                {entry.note && <blockquote>{entry.note}</blockquote>}
              </article>
            )) : <p className="journal-empty">Your saved reflections will be here when you add a goal.</p>}
          </div>
        )}
      </section>
    </>
  );
};
