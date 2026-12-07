import { useState, type FormEvent } from 'react';
import { Heart, ListPlus, Trash2 } from 'lucide-react';
import type { Book } from '../../api/openLibrary';
import { coverUrl } from '../../api/openLibrary';
import {
  newEntry, saveEntry, STATUSES, toggleFavorite, useLibrary,
  type LibraryEntry, type ReadingStatus,
} from '../../store/library';
import Modal from '../ui/Modal';
import BookCover from '../ui/BookCover';
import { StarInput } from '../ui/StarRating';
import { useBookActions } from '../../context/BookActionsContext';
import './EntryEditor.css';

interface EntryEditorProps {
  book: Book;
  onClose: () => void;
  onSaved: (status: ReadingStatus) => void;
  onRemove: () => void;
}

export default function EntryEditor({ book, onClose, onSaved, onRemove }: EntryEditorProps) {
  const existing = useLibrary((s) => s.entries[book.id]);
  const favorite = useLibrary((s) => s.favorites.includes(book.id));
  const { openListPicker } = useBookActions();
  const [form, setForm] = useState<LibraryEntry>(() => existing ?? newEntry(book));

  function set<K extends keyof LibraryEntry>(key: K, value: LibraryEntry[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    saveEntry(book, {
      status: form.status,
      score: form.score,
      progress: Math.max(0, form.progress || 0),
      totalPages: Math.max(0, form.totalPages || 0),
      startedAt: form.startedAt,
      finishedAt: form.finishedAt,
      rereads: Math.max(0, form.rereads || 0),
      notes: form.notes.trim(),
    });
    onSaved(form.status);
    onClose();
  }

  const banner = (
    <div className="editorBanner">
      {book.coverId && (
        <div className="editorBannerBg" style={{ backgroundImage: `url(${coverUrl(book.coverId, 'M')})` }} />
      )}
      <div className="editorBannerContent">
        <BookCover coverId={book.coverId} title={book.title} className="editorCover" />
        <div className="editorBannerText">
          <strong>{book.title}</strong>
          {book.authors.length > 0 && <span>{book.authors.slice(0, 2).join(', ')}</span>}
        </div>
        <button
          type="button"
          className={`iconBtn editorFav ${favorite ? 'isFav' : ''}`}
          onClick={() => toggleFavorite(book)}
          aria-pressed={favorite}
          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart size={20} />
        </button>
      </div>
    </div>
  );

  const pct = form.totalPages ? Math.round((Math.min(form.progress, form.totalPages) / form.totalPages) * 100) : 0;

  return (
    <Modal
      open
      onClose={onClose}
      title={existing ? 'Edit library entry' : 'Add to library'}
      size="md"
      banner={banner}
      footer={
        <>
          {existing && (
            <button type="button" className="btn btnGhost editorDelete" onClick={onRemove}>
              <Trash2 size={16} /> Remove
            </button>
          )}
          <button type="button" className="btn btnGhost" onClick={() => openListPicker(book)}>
            <ListPlus size={16} /> Lists
          </button>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn btnSecondary" onClick={onClose}>Cancel</button>
          <button type="submit" form="entryForm" className="btn btnPrimary">Save</button>
        </>
      }
    >
      <form id="entryForm" className="editorForm" onSubmit={handleSubmit}>
        <div className="editorStatusRow" role="radiogroup" aria-label="Status">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={form.status === s.id}
              className={`statusPill ${form.status === s.id ? 'active' : ''}`}
              style={{ ['--pill' as string]: s.color }}
              onClick={() => set('status', s.id)}
            >
              <span className="statusDot" style={{ background: s.color }} />
              {s.label}
            </button>
          ))}
        </div>

        <div className="field">
          <span className="fieldLabel">Score</span>
          <StarInput value={form.score} onChange={(v) => set('score', v)} />
        </div>

        <div className="editorGrid">
          <label className="field">
            <span className="fieldLabel">Pages read</span>
            <div className="progressInput">
              <input
                className="input"
                type="number"
                min={0}
                max={form.totalPages || undefined}
                value={form.progress || ''}
                placeholder="0"
                onChange={(e) => set('progress', Number(e.target.value))}
              />
              <button
                type="button"
                className="btn btnSecondary btnSm"
                onClick={() => set('progress', Math.min((form.progress || 0) + 10, form.totalPages || Infinity))}
              >
                +10
              </button>
            </div>
          </label>
          <label className="field">
            <span className="fieldLabel">Total pages</span>
            <input
              className="input"
              type="number"
              min={0}
              value={form.totalPages || ''}
              placeholder="Unknown"
              onChange={(e) => set('totalPages', Number(e.target.value))}
            />
          </label>
          {form.totalPages > 0 && (
            <div className="editorProgress">
              <div className="progressTrack"><div className="progressFill" style={{ width: `${pct}%` }} /></div>
              <span>{pct}%</span>
            </div>
          )}
          <label className="field">
            <span className="fieldLabel">Started</span>
            <input className="input" type="date" value={form.startedAt} onChange={(e) => set('startedAt', e.target.value)} />
          </label>
          <label className="field">
            <span className="fieldLabel">Finished</span>
            <input className="input" type="date" value={form.finishedAt} onChange={(e) => set('finishedAt', e.target.value)} />
          </label>
          <label className="field">
            <span className="fieldLabel">Total rereads</span>
            <input
              className="input"
              type="number"
              min={0}
              value={form.rereads || ''}
              placeholder="0"
              onChange={(e) => set('rereads', Number(e.target.value))}
            />
          </label>
        </div>

        <label className="field">
          <span className="fieldLabel">Notes</span>
          <textarea
            className="textarea"
            value={form.notes}
            placeholder="Thoughts, quotes, where you left off…"
            onChange={(e) => set('notes', e.target.value)}
            maxLength={2000}
          />
        </label>
      </form>
    </Modal>
  );
}
