import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, LayoutGrid, Library, List, Search } from 'lucide-react';
import type { Book } from '../api/openLibrary';
import { STATUSES, useLibrary, type LibraryEntry, type ReadingStatus } from '../store/library';
import BookGrid, { type ViewMode } from '../Components/BookCard/BookGrid';
import { useDocumentTitle, useStoredState } from '../hooks';
import './LibraryPage.css';

type Tab = 'all' | ReadingStatus | 'favorites';
type SortKey = 'updated' | 'added' | 'title' | 'author' | 'score' | 'progress' | 'year';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'updated', label: 'Last updated' },
  { value: 'added', label: 'Date added' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'score', label: 'Your score' },
  { value: 'progress', label: 'Progress' },
  { value: 'year', label: 'Publication year' },
];

interface Item {
  book: Book;
  entry?: LibraryEntry;
  favIndex: number;
}

function compare(sort: SortKey) {
  return (a: Item, b: Item): number => {
    switch (sort) {
      case 'title': return a.book.title.localeCompare(b.book.title);
      case 'author': return (a.book.authors[0] ?? '').localeCompare(b.book.authors[0] ?? '');
      case 'score': return (b.entry?.score ?? 0) - (a.entry?.score ?? 0);
      case 'progress': {
        const p = (i: Item) => (i.entry?.totalPages ? i.entry.progress / i.entry.totalPages : 0);
        return p(b) - p(a);
      }
      case 'year': return (b.book.year ?? 0) - (a.book.year ?? 0);
      case 'added': return (b.entry?.addedAt ?? 0) - (a.entry?.addedAt ?? 0) || a.favIndex - b.favIndex;
      default: return (b.entry?.updatedAt ?? 0) - (a.entry?.updatedAt ?? 0) || a.favIndex - b.favIndex;
    }
  };
}

export default function LibraryPage() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('status') ?? 'all') as Tab;
  const entries = useLibrary((s) => s.entries);
  const favorites = useLibrary((s) => s.favorites);
  const books = useLibrary((s) => s.books);
  const [view, setView] = useStoredState<ViewMode>('litscout:library-view', 'grid');
  const [sort, setSort] = useStoredState<SortKey>('litscout:library-sort', 'updated');
  const [filter, setFilter] = useState('');
  useDocumentTitle('Library');

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: 0, favorites: favorites.length };
    for (const e of Object.values(entries)) {
      c.all += 1;
      c[e.status] = (c[e.status] ?? 0) + 1;
    }
    return c;
  }, [entries, favorites]);

  const items = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const matches = (b: Book) => !q || b.title.toLowerCase().includes(q) || b.authors.some((a) => a.toLowerCase().includes(q));
    let list: Item[];
    if (tab === 'favorites') {
      list = favorites.map((id, i) => ({ book: books[id], entry: entries[id], favIndex: i }));
    } else {
      list = Object.values(entries)
        .filter((e) => tab === 'all' || e.status === tab)
        .map((e) => ({ book: books[e.bookId], entry: e, favIndex: 0 }));
    }
    return list.filter((i) => i.book && matches(i.book)).sort(compare(sort));
  }, [tab, entries, favorites, books, filter, sort]);

  const groups = useMemo(() => {
    if (tab !== 'all') return null;
    return STATUSES
      .map((s) => ({ status: s, items: items.filter((i) => i.entry?.status === s.id) }))
      .filter((g) => g.items.length > 0);
  }, [tab, items]);

  const isEmpty = tab === 'favorites' ? favorites.length === 0 : counts.all === 0;

  function setTab(t: Tab) {
    setSp(t === 'all' ? {} : { status: t }, { replace: true });
  }

  const tabs: { id: Tab; label: string; color?: string }[] = [
    { id: 'all', label: 'All' },
    ...STATUSES.map((s) => ({ id: s.id as Tab, label: s.label, color: s.color })),
    { id: 'favorites', label: 'Favorites' },
  ];

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">My Library</h1>
          <p className="pageSubtitle">{counts.all} {counts.all === 1 ? 'book' : 'books'} tracked · {counts.favorites} favorites</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.color && <span className="statusDot" style={{ background: t.color }} />}
            {t.id === 'favorites' && <Heart size={14} />}
            {t.label}
            <span className="tabCount">{counts[t.id] ?? 0}</span>
          </button>
        ))}
      </div>

      {isEmpty ? (
        <div className="emptyState">
          {tab === 'favorites' ? <Heart size={40} /> : <Library size={40} />}
          <h3>{tab === 'favorites' ? 'No favorites yet' : 'Your library is empty'}</h3>
          <p>
            {tab === 'favorites'
              ? 'Tap the heart on any book to keep it here.'
              : 'Find a book and use “Add to Library” to track what you’re reading, plan your next read, and rate what you finish.'}
          </p>
          <Link to="/browse" className="btn btnPrimary">Find books</Link>
        </div>
      ) : (
        <>
          <div className="libraryToolbar">
            <div className="libraryFilter">
              <Search size={16} />
              <input
                className="input"
                type="search"
                placeholder="Filter by title or author"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </div>
            <select className="select selectInline" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort by">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <div className="viewToggle" role="group" aria-label="View">
              <button className={`iconBtn ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} aria-pressed={view === 'grid'} aria-label="Grid view"><LayoutGrid size={18} /></button>
              <button className={`iconBtn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view"><List size={18} /></button>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="emptyState">
              <h3>Nothing here</h3>
              <p>{filter ? `No books match “${filter}”.` : 'No books with this status yet.'}</p>
            </div>
          ) : groups ? (
            groups.map((g) => (
              <section key={g.status.id} className="section">
                <div className="sectionHeader">
                  <h2 className="sectionTitle libraryGroupTitle">
                    <span className="statusDot" style={{ background: g.status.color }} />
                    {g.status.label} <span className="muted">· {g.items.length}</span>
                  </h2>
                  <button className="sectionLink linkButton" onClick={() => setTab(g.status.id)}>Only {g.status.label.toLowerCase()}</button>
                </div>
                <BookGrid books={g.items.map((i) => i.book)} view={view} />
              </section>
            ))
          ) : (
            <BookGrid books={items.map((i) => i.book)} view={view} />
          )}
        </>
      )}
    </div>
  );
}
