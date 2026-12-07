import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import {
  DEFAULT_SEARCH, PAGE_SIZE, isAbort, searchBooks,
  type Book, type SearchParams,
} from '../api/openLibrary';
import Filters from '../Components/Filters/Filters';
import BookGrid, { type ViewMode } from '../Components/BookCard/BookGrid';
import { useDocumentTitle, useStoredState } from '../hooks';

const PARAM_KEYS = Object.keys(DEFAULT_SEARCH) as (keyof SearchParams)[];

function readParams(sp: URLSearchParams): SearchParams {
  const p = { ...DEFAULT_SEARCH };
  for (const key of PARAM_KEYS) {
    const v = sp.get(key);
    if (v !== null) (p as Record<string, string>)[key] = v;
  }
  return p;
}

interface Results {
  key: string;
  books: Book[];
  total: number;
}

// Results survive navigation (e.g. book page → back) for the whole session.
const resultsCache = new Map<string, Results>();

export default function BrowsePage() {
  const [sp, setSp] = useSearchParams();
  const params = useMemo(() => readParams(sp), [sp]);
  const key = JSON.stringify(params);
  const [view, setView] = useStoredState<ViewMode>('litscout:view', 'grid');

  const [results, setResults] = useState<Results>(() => resultsCache.get(key) ?? { key, books: [], total: -1 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const sentinel = useRef<HTMLDivElement | null>(null);

  useDocumentTitle(params.q ? `“${params.q}”` : params.genre || 'Browse');

  const load = useCallback((current: Results) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setLoading(true);
    setError(false);
    searchBooks(JSON.parse(current.key) as SearchParams, current.books.length, PAGE_SIZE, ctrl.signal)
      .then(({ books, total }) => {
        // Open Library occasionally repeats a work across pages; keep ids unique.
        const seen = new Set(current.books.map((b) => b.id));
        const next: Results = {
          key: current.key,
          books: [...current.books, ...books.filter((b) => !seen.has(b.id))],
          // An empty page means we've hit the end, whatever numFound says.
          total: books.length === 0 ? current.books.length : total,
        };
        resultsCache.set(current.key, next);
        setResults(next);
        setLoading(false);
      })
      .catch((err) => {
        if (isAbort(err)) return;
        console.error(err);
        setError(true);
        setLoading(false);
      });
  }, []);

  // New search: restore from cache or fetch the first page.
  useEffect(() => {
    const cached = resultsCache.get(key);
    if (cached) {
      controller.current?.abort();
      setResults(cached);
      setLoading(false);
      setError(false);
    } else {
      const fresh = { key, books: [], total: -1 };
      setResults(fresh);
      load(fresh);
    }
    return () => controller.current?.abort();
  }, [key, load]);

  const hasMore = results.total < 0 || results.books.length < results.total;

  // Infinite scroll.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || loading || error || !hasMore || results.books.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) load(results);
      },
      { rootMargin: '600px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [results, loading, error, hasMore, load]);

  function update(changes: Partial<SearchParams>) {
    const next = { ...params, ...changes };
    const out = new URLSearchParams();
    for (const k of PARAM_KEYS) {
      if (next[k] !== DEFAULT_SEARCH[k]) out.set(k, String(next[k]));
    }
    // New text searches get their own history entry; filter tweaks replace it.
    setSp(out, { replace: changes.q === undefined });
  }

  const initialLoading = loading && results.books.length === 0;

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">{params.q ? `Results for “${params.q}”` : params.genre ? params.genre : 'Browse books'}</h1>
          <p className="pageSubtitle">
            {results.total >= 0
              ? `${results.total.toLocaleString()} ${results.total === 1 ? 'book' : 'books'}`
              : 'Searching Open Library…'}
          </p>
        </div>
      </div>

      <Filters params={params} onChange={update} view={view} onViewChange={setView} />

      {!initialLoading && !error && results.total === 0 ? (
        <div className="emptyState">
          <SearchX size={40} />
          <h3>No books found</h3>
          <p>Try a different spelling, search in “Everything”, or remove a filter or two.</p>
          <button className="btn btnSecondary" onClick={() => update({ ...DEFAULT_SEARCH, q: params.q })}>
            Clear filters
          </button>
        </div>
      ) : (
        <BookGrid books={results.books} view={view} loadingCount={loading ? (view === 'grid' ? 12 : 6) : 0} />
      )}

      {error && (
        <div className="emptyState" style={{ marginTop: '1.5rem' }}>
          <h3>Couldn't reach Open Library</h3>
          <p>Check your connection and try again.</p>
          <button className="btn btnPrimary" onClick={() => load(results)}>Retry</button>
        </div>
      )}

      <div ref={sentinel} aria-hidden="true" style={{ height: 1 }} />

      {!hasMore && results.books.length > PAGE_SIZE && (
        <p className="muted" style={{ textAlign: 'center', marginTop: '2rem' }}>You've reached the end.</p>
      )}
    </div>
  );
}
