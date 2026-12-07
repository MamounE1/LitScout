import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ListOrdered, Plus } from 'lucide-react';
import { createList, useLibrary, type CustomList } from '../store/library';
import type { Book } from '../api/openLibrary';
import BookCover from '../Components/ui/BookCover';
import Modal from '../Components/ui/Modal';
import { useDocumentTitle } from '../hooks';
import './ListsPage.css';

const STARTERS = [
  { name: 'Desert island books', description: 'The ones I would never give away.' },
  { name: 'Summer reading', description: 'Light, fun, perfect for the beach.' },
  { name: 'Book club picks', description: 'Up next for the group.' },
];

export default function ListsPage() {
  const lists = useLibrary((s) => s.lists);
  const books = useLibrary((s) => s.books);
  const [creating, setCreating] = useState(false);
  useDocumentTitle('Lists');

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">My Lists</h1>
          <p className="pageSubtitle">Curate collections, rank favorites, plan what's next.</p>
        </div>
        <button className="btn btnPrimary" onClick={() => setCreating(true)}>
          <Plus size={16} /> New list
        </button>
      </div>

      {lists.length === 0 ? (
        <div className="emptyState">
          <ListOrdered size={40} />
          <h3>No lists yet</h3>
          <p>Lists are great for themes, rankings, gift ideas or a book club queue. Start one below, or add books to a list from any book's menu.</p>
          <button className="btn btnPrimary" onClick={() => setCreating(true)}><Plus size={16} /> Create a list</button>
        </div>
      ) : (
        <div className="listGrid">
          {lists.map((list) => <ListCard key={list.id} list={list} books={books} />)}
        </div>
      )}

      {creating && <ListFormModal onClose={() => setCreating(false)} />}
    </div>
  );
}

function ListCard({ list, books }: { list: CustomList; books: Record<string, Book> }) {
  const covers = list.bookIds.slice(0, 4).map((id) => books[id]).filter(Boolean);
  return (
    <Link to={`/lists/${list.id}`} className="listCard">
      <div className={`listCollage n${covers.length}`}>
        {covers.length === 0 ? (
          <div className="listCollageEmpty"><ListOrdered size={28} /></div>
        ) : (
          covers.map((b) => <BookCover key={b.id} coverId={b.coverId} title={b.title} size="S" />)
        )}
      </div>
      <div className="listCardText">
        <strong>{list.name}</strong>
        <span className="muted">
          {list.bookIds.length} {list.bookIds.length === 1 ? 'book' : 'books'} · updated {new Date(list.updatedAt).toLocaleDateString()}
        </span>
        {list.description && <p>{list.description}</p>}
      </div>
    </Link>
  );
}

/** Create a list (no `list`) or edit an existing one. */
export function ListFormModal({ list, onClose, onSave }: {
  list?: CustomList;
  onClose: () => void;
  onSave?: (name: string, description: string) => void;
}) {
  const navigate = useNavigate();
  const [name, setName] = useState(list?.name ?? '');
  const [description, setDescription] = useState(list?.description ?? '');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (onSave) {
      onSave(name.trim(), description.trim());
      onClose();
    } else {
      const created = createList(name, description);
      onClose();
      navigate(`/lists/${created.id}`);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={list ? 'Edit list' : 'New list'}
      size="sm"
      footer={
        <>
          <button className="btn btnSecondary" onClick={onClose}>Cancel</button>
          <button className="btn btnPrimary" type="submit" form="listForm" disabled={!name.trim()}>
            {list ? 'Save' : 'Create'}
          </button>
        </>
      }
    >
      <form id="listForm" onSubmit={submit} className="listForm">
        <label className="field">
          <span className="fieldLabel">Name</span>
          <input className="input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="e.g. Best sci-fi of all time" />
        </label>
        <label className="field">
          <span className="fieldLabel">Description <span className="muted">(optional)</span></span>
          <textarea className="textarea" value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} />
        </label>
        {!list && (
          <div className="listStarters">
            <span className="fieldLabel">Need an idea?</span>
            <div className="chipRow">
              {STARTERS.map((s) => (
                <button type="button" key={s.name} className="chip" onClick={() => { setName(s.name); setDescription(s.description); }}>
                  {s.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}
