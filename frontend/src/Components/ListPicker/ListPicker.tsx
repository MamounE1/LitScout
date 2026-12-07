import { useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import type { Book } from '../../api/openLibrary';
import { createList, toggleInList, useLibrary } from '../../store/library';
import Modal from '../ui/Modal';
import { useToast } from '../../context/ToastContext';
import './ListPicker.css';

export default function ListPicker({ book, onClose }: { book: Book; onClose: () => void }) {
  const lists = useLibrary((s) => s.lists);
  const toast = useToast();
  const [name, setName] = useState('');

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const list = createList(name, '', book);
    toast(`Created “${list.name}” and added the book`);
    setName('');
  }

  return (
    <Modal open onClose={onClose} title="Add to lists" size="sm">
      <p className="pickerBook">{book.title}</p>

      {lists.length === 0 ? (
        <p className="muted pickerEmpty">You don't have any lists yet. Create your first one below.</p>
      ) : (
        <ul className="pickerList">
          {lists.map((list) => {
            const checked = list.bookIds.includes(book.id);
            return (
              <li key={list.id}>
                <button
                  className={`pickerItem ${checked ? 'checked' : ''}`}
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleInList(list.id, book)}
                >
                  <span className="pickerBox">{checked && <Check size={14} strokeWidth={3} />}</span>
                  <span className="pickerName">{list.name}</span>
                  <span className="muted pickerCount">{list.bookIds.length}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form className="pickerNew" onSubmit={handleCreate}>
        <input
          className="input"
          placeholder="New list name"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="btn btnPrimary" disabled={!name.trim()}>
          <Plus size={16} /> Create
        </button>
      </form>
    </Modal>
  );
}
