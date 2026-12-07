import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import type { Book } from '../../api/openLibrary';
import { statusInfo, useLibrary } from '../../store/library';
import { useBookActions } from '../../context/BookActionsContext';
import BookCover from '../ui/BookCover';
import StatusMenu from '../StatusMenu/StatusMenu';
import './BookCard.css';

interface BookRowProps {
  book: Book;
  rank?: number;
  extra?: ReactNode;
}

/** Compact list-view row: cover, title, metadata, your entry, actions. */
export default function BookRow({ book, rank, extra }: BookRowProps) {
  const entry = useLibrary((s) => s.entries[book.id]);
  const favorite = useLibrary((s) => s.favorites.includes(book.id));
  const { toggleFavorite, openEditor } = useBookActions();
  const status = entry ? statusInfo(entry.status) : null;
  const pct = entry && entry.totalPages ? Math.round((entry.progress / entry.totalPages) * 100) : 0;

  return (
    <article className="bookRow">
      {rank !== undefined && <span className="rowRank">{rank}</span>}
      <Link to={`/book/${book.id}`} className="rowCover" aria-label={book.title}>
        <BookCover coverId={book.coverId} title={book.title} size="S" />
      </Link>
      <div className="rowMain">
        <Link to={`/book/${book.id}`} className="rowTitle">{book.title}</Link>
        <div className="rowSub">
          {book.authors.length > 0 && (
            book.authorKeys[0]
              ? <Link to={`/author/${book.authorKeys[0]}`}>{book.authors.slice(0, 2).join(', ')}</Link>
              : <span>{book.authors.slice(0, 2).join(', ')}</span>
          )}
        </div>
        {book.subjects && book.subjects.length > 0 && (
          <div className="rowTags">
            {book.subjects.slice(0, 3).map((s) => (
              <Link key={s} to={`/browse?genre=${encodeURIComponent(s)}`} className="rowTag">{s}</Link>
            ))}
          </div>
        )}
      </div>
      <div className="rowMeta">
        {book.rating !== undefined && book.rating > 0 && (
          <span className="rowRating"><Star size={13} /> {book.rating.toFixed(1)}</span>
        )}
        <span>{book.year ?? '—'}</span>
        <span>{book.pages ? `${book.pages} pp` : '—'}</span>
      </div>
      <button
        className="rowEntry"
        onClick={() => openEditor(book)}
        title={status ? 'Edit library entry' : 'Add to library'}
      >
        {status ? (
          <>
            <span className="rowStatus"><span className="statusDot" style={{ background: status.color }} />{status.label}</span>
            <span className="rowEntryMeta">
              {entry!.score > 0 ? `${entry!.score}/10` : 'No score'}
              {entry!.totalPages > 0 && ` · ${pct}%`}
            </span>
          </>
        ) : (
          <span className="muted">Not in library</span>
        )}
      </button>
      <div className="rowActions">
        <button
          className={`iconBtn ${favorite ? 'rowFav' : ''}`}
          onClick={() => toggleFavorite(book)}
          aria-pressed={favorite}
          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart size={18} />
        </button>
        <StatusMenu book={book} variant="icon" align="right" />
        {extra}
      </div>
    </article>
  );
}

export function BookRowSkeleton() {
  return (
    <div className="bookRow" aria-hidden="true">
      <div className="skeleton rowCover" style={{ aspectRatio: '2 / 3' }} />
      <div className="rowMain">
        <div className="skeleton" style={{ height: 14, width: '50%' }} />
        <div className="skeleton" style={{ height: 12, width: '30%', marginTop: 8 }} />
      </div>
    </div>
  );
}
