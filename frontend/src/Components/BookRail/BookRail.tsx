import { Link } from 'react-router-dom';
import type { Book } from '../../api/openLibrary';
import { useAsync, useInView } from '../../hooks';
import BookGrid from '../BookCard/BookGrid';

interface BookRailProps {
  title: string;
  viewAllTo?: string;
  load: (signal: AbortSignal) => Promise<Book[]>;
  /** Unique key for the loader (re-fetches when it changes). */
  loadKey: string;
  ranked?: boolean;
}

/** A Discover-page section: one row of books that loads when scrolled near. */
export default function BookRail({ title, viewAllTo, load, loadKey, ranked }: BookRailProps) {
  const [ref, inView] = useInView<HTMLElement>('300px');
  const { data, error, loading, retry } = useAsync(load, [loadKey], inView);

  return (
    <section className="section" ref={ref}>
      <div className="sectionHeader">
        <h2 className="sectionTitle">{title}</h2>
        {viewAllTo && <Link to={viewAllTo} className="sectionLink">View all</Link>}
      </div>
      {error ? (
        <div className="emptyState" style={{ padding: '1.5rem' }}>
          <p>Couldn't load this section.</p>
          <button className="btn btnSecondary btnSm" onClick={retry}>Try again</button>
        </div>
      ) : (
        <BookGrid
          books={data?.slice(0, 12) ?? []}
          loadingCount={loading || !inView ? 6 : 0}
          ranked={ranked}
          compact
        />
      )}
    </section>
  );
}
