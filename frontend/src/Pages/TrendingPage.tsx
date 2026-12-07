import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List } from 'lucide-react';
import { getTrending, type TrendingPeriod } from '../api/openLibrary';
import { useAsync, useDocumentTitle, useStoredState } from '../hooks';
import BookGrid, { type ViewMode } from '../Components/BookCard/BookGrid';

const PERIODS: { id: TrendingPeriod; label: string }[] = [
  { id: 'daily', label: 'Today' },
  { id: 'weekly', label: 'This week' },
  { id: 'monthly', label: 'This month' },
  { id: 'yearly', label: 'This year' },
  { id: 'forever', label: 'All time' },
];

export default function TrendingPage() {
  const [sp, setSp] = useSearchParams();
  const period = (PERIODS.find((p) => p.id === sp.get('period'))?.id ?? 'weekly') as TrendingPeriod;
  const [view, setView] = useStoredState<ViewMode>('litscout:view', 'grid');
  const { data, loading, error, retry } = useAsync((signal) => getTrending(period, 60, signal), [period]);
  useDocumentTitle('Trending');

  return (
    <div className="page">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Trending</h1>
          <p className="pageSubtitle">What Open Library readers are logging right now.</p>
        </div>
        <div className="viewToggle" role="group" aria-label="View">
          <button className={`iconBtn ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} aria-pressed={view === 'grid'} aria-label="Grid view"><LayoutGrid size={18} /></button>
          <button className={`iconBtn ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view"><List size={18} /></button>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            role="tab"
            aria-selected={p.id === period}
            className={`tab ${p.id === period ? 'active' : ''}`}
            onClick={() => setSp(p.id === 'weekly' ? {} : { period: p.id }, { replace: true })}
          >
            {p.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="emptyState">
          <h3>Couldn't load trending books</h3>
          <button className="btn btnPrimary" onClick={retry}>Retry</button>
        </div>
      ) : (
        <BookGrid books={loading ? [] : data ?? []} view={view} loadingCount={loading ? 18 : 0} ranked />
      )}
    </div>
  );
}
