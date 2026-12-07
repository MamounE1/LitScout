import { Check, ChevronDown, ListPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Book } from '../../api/openLibrary';
import { STATUSES, statusInfo, useLibrary } from '../../store/library';
import { useBookActions } from '../../context/BookActionsContext';
import Menu from '../ui/Menu';

interface StatusMenuProps {
  book: Book;
  /** "button": full labelled button (details page). "icon": compact round button (cards). */
  variant?: 'button' | 'icon';
  align?: 'left' | 'right';
}

/** Quick "add to library / change status" dropdown, AniList style. */
export default function StatusMenu({ book, variant = 'button', align = 'left' }: StatusMenuProps) {
  const entry = useLibrary((s) => s.entries[book.id]);
  const { setStatus, openEditor, openListPicker, removeFromLibrary } = useBookActions();
  const current = entry ? statusInfo(entry.status) : null;

  return (
    <Menu
      align={align}
      sheetTitle={book.title}
      trigger={({ open, toggle }) =>
        variant === 'icon' ? (
          <button
            className="cardAction"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggle();
            }}
            aria-label={current ? `Status: ${current.label}. Change status` : 'Add to library'}
            aria-expanded={open}
            title={current ? current.label : 'Add to library'}
          >
            {current ? <span className="statusDot" style={{ background: current.color }} /> : <Plus size={16} />}
          </button>
        ) : (
          <button
            className={`btn ${current ? 'btnSecondary' : 'btnPrimary'} statusMenuBtn`}
            onClick={toggle}
            aria-expanded={open}
          >
            {current ? (
              <>
                <span className="statusDot" style={{ background: current.color }} />
                {current.label}
              </>
            ) : (
              <>
                <Plus size={16} /> Add to Library
              </>
            )}
            <ChevronDown size={16} />
          </button>
        )
      }
    >
      {(close) => (
        <>
          {STATUSES.map((s) => (
            <button
              key={s.id}
              className={`menuItem ${entry?.status === s.id ? 'selected' : ''}`}
              role="menuitemradio"
              aria-checked={entry?.status === s.id}
              onClick={() => {
                close();
                if (entry?.status !== s.id) setStatus(book, s.id);
              }}
            >
              <span className="statusDot" style={{ background: s.color }} />
              {s.label}
              {entry?.status === s.id && <Check size={16} className="menuCheck" />}
            </button>
          ))}
          <div className="menuDivider" />
          <button className="menuItem" role="menuitem" onClick={() => { close(); openEditor(book); }}>
            <Pencil size={16} /> {entry ? 'Edit details…' : 'Add with details…'}
          </button>
          <button className="menuItem" role="menuitem" onClick={() => { close(); openListPicker(book); }}>
            <ListPlus size={16} /> Add to list…
          </button>
          {entry && (
            <button className="menuItem danger" role="menuitem" onClick={() => { close(); removeFromLibrary(book); }}>
              <Trash2 size={16} /> Remove from library
            </button>
          )}
        </>
      )}
    </Menu>
  );
}
