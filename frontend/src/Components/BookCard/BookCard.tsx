import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Star } from 'lucide-react';
import type { Book } from '../../api/openLibrary';
import { statusInfo, useLibrary } from '../../store/library';
import { useBookActions } from '../../context/BookActionsContext';
import BookCover from '../ui/BookCover';
import StatusMenu from '../StatusMenu/StatusMenu';
import './BookCard.css';

interface BookCardProps {
  book: Book;
  rank?: number;
  /** Extra controls rendered under the card (e.g. list reordering). */
  extra?: ReactNode;
}

export default function BookCard({ book, rank, extra }: BookCardProps) {
  const entry = useLibrary((s) => s.entries[book.id]);
  const favorite = useLibrary((s) => s.favorites.includes(book.id));
  const { toggleFavorite } = useBookActions();
  const status = entry ? statusInfo(entry.status) : null;
  const pct = entry && entry.totalPages ? Math.round((entry.progress / entry.totalPages) * 100) : 0;

  return (
    <article className="bookCard">
      <div className="bookCardMedia">
        <Link to={`/book/${book.id}`} className="bookCardCoverLink" aria-label={book.title}>
          <BookCover coverId={book.coverId} title={book.title} />
          {rank !== undefined && <span className="cardRank">#{rank}</span>}
          {book.rating !== undefined && book.rating > 0 && (
            <span className="cardRating" title={`${book.rating.toFixed(2)} average from ${book.ratingCount ?? 0} ratings`}>
              <Star size={12} /> {book.rating.toFixed(1)}
            </span>
          )}
          {status && (
            <span className="cardStatus" style={{ ['--status' as string]: status.color }}>
              <span className="cardStatusLabel"><span className="statusDot" style={{ background: status.color }} /><span className="cardStatusText">{status.label}</span></span>
              {entry!.status === 'reading' && entry!.totalPages > 0 && <span>{pct}%</span>}
              {entry!.score > 0 && entry!.status !== 'reading' && <span>{entry!.score}/10</span>}
            </span>
          )}
        </Link>
        <div className={`cardActions ${favorite ? 'hasFav' : ''}`}>
          <button
            className={`cardAction cardFav ${favorite ? 'isFav' : ''}`}
            onClick={() => toggleFavorite(book)}
            aria-pressed={favorite}
            aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
            title={favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart size={16} />
          </button>
          <StatusMenu book={book} variant="icon" align="right" />
        </div>
      </div>
      <Link to={`/book/${book.id}`} className="bookCardTitle" title={book.title}>
        {book.title}
      </Link>
      {book.authors.length > 0 && (
        <div className="bookCardAuthor">
          {book.authorKeys[0] ? (
            <Link to={`/author/${book.authorKeys[0]}`}>{book.authors[0]}</Link>
          ) : (
            book.authors[0]
          )}
          {book.year && <span className="bookCardYear"> · {book.year}</span>}
        </div>
      )}
      {extra}
    </article>
  );
}

export function BookCardSkeleton() {
  return (
    <div className="bookCard" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '2 / 3' }} />
      <div className="skeleton" style={{ height: 14, marginTop: 10, width: '90%' }} />
      <div className="skeleton" style={{ height: 12, marginTop: 6, width: '60%' }} />
    </div>
  );
}
