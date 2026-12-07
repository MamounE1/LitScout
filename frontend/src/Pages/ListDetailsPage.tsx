import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, Download, LayoutGrid, List, Pencil, Search, Trash2, X } from 'lucide-react';
import {
  deleteList, getLibrary, moveInList, restoreList, toggleInList, updateList, useLibrary,
} from '../store/library';
import BookGrid, { type ViewMode } from '../Components/BookCard/BookGrid';
import { ListFormModal } from './ListsPage';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle, useStoredState } from '../hooks';
import './ListsPage.css';

export default function ListDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const list = useLibrary((s) => s.lists.find((l) => l.id === id));
  const books = useLibrary((s) => s.books);
  const navigate = useNavigate();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [view, setView] = useStoredState<ViewMode>('litscout:list-view', 'list');
  useDocumentTitle(list?.name ?? 'List');

  const items = useMemo(() => (list ? list.bookIds.map((bid) => books[bid]).filter(Boolean) : []), [list, books]);

  if (!list) {
    return (
      <div className="page">
        <div className="emptyState">
          <h3>List not found</h3>
          <p>It may have been deleted.</p>
          <Link to="/lists" className="btn btnPrimary">Back to lists</Link>
        </div>
      </div>
    );
  }

  function handleDelete() {
    if (!list) return;
    const snapshot = list;
    const snapshotBooks = list.bookIds.map((bid) => getLibrary().books[bid]).filter(Boolean);
    deleteList(list.id);
    navigate('/lists');
    toast(`Deleted “${snapshot.name}”`, { label: 'Undo', onClick: () => restoreList(snapshot, snapshotBooks) });
  }

  function handleExport() {
    if (!list) return;
    const lines = [`# ${list.name}`, list.description, '', ...items.map((b, i) => `${i + 1}. ${b.title}${b.authors[0] ? ` by ${b.authors[0]}` : ''}`)];
    const blob = new Blob([lines.filter((l, i) => l || i > 1).join('\n')], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${list.name.replace(/[^\w-]+/g, '-').toLowerCase() || 'list'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="page">
      <Link to="/lists" className="backLink"><ArrowLeft size={16} /> All lists</Link>

      <div className="pageHeader">
        <div style={{ minWidth: 0 }}>
          <h1 className="pageTitle">{list.name}</h1>
          {list.description && <p className="pageSubtitle">{list.description}</p>}
          <p className="muted" style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>
            {list.bookIds.length} {list.bookIds.length === 1 ? 'book' : 'books'} · created {new Date(list.createdAt).toLocaleDateString()}
          </p>
        </div>
        <div className="listHeaderActions">
          <button className="btn btnSecondary btnSm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</button>
          <button className="btn btnSecondary btnSm" onClick={handleExport} disabled={items.length === 0}><Download size={14} /> Export</button>
          <button className="btn btnDanger btnSm" onClick={handleDelete}><Trash2 size={14} /> Delete</button>
          <div className="viewToggle" role="group" aria-label="View">
            <button className={`iconBtn ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} aria-pressed={view === 'grid'} aria-label="Grid view"><LayoutGrid size={18} /></button>
            <button className={`iconBtn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view"><List size={18} /></button>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="emptyState">
          <Search size={36} />
          <h3>This list is empty</h3>
          <p>Open any book's menu (the “+” on a cover) and choose “Add to list…”.</p>
          <Link to="/browse" className="btn btnPrimary">Find books</Link>
        </div>
      ) : (
        <BookGrid
          books={items}
          view={view}
          ranked
          renderExtra={(book, i) => (
            <div className={view === 'list' ? 'listItemControls' : 'listItemControls listItemControlsGrid'}>
              <button className="iconBtn" onClick={() => moveInList(list.id, book.id, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={16} /></button>
              <button className="iconBtn" onClick={() => moveInList(list.id, book.id, 1)} disabled={i === items.length - 1} aria-label="Move down"><ArrowDown size={16} /></button>
              <button
                className="iconBtn"
                onClick={() => {
                  toggleInList(list.id, book);
                  toast(`Removed from “${list.name}”`, {
                    label: 'Undo',
                    onClick: () => {
                      toggleInList(list.id, book);
                      // Put it back where it was.
                      const ids = getLibrary().lists.find((l) => l.id === list.id)?.bookIds ?? [];
                      const without = ids.filter((x) => x !== book.id);
                      without.splice(i, 0, book.id);
                      updateList(list.id, { bookIds: without });
                    },
                  });
                }}
                aria-label="Remove from list"
              >
                <X size={16} />
              </button>
            </div>
          )}
        />
      )}

      {editing && (
        <ListFormModal
          list={list}
          onClose={() => setEditing(false)}
          onSave={(name, description) => updateList(list.id, { name, description })}
        />
      )}
    </div>
  );
}
