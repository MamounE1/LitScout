import type { ReactNode } from 'react';
import type { Book } from '../../api/openLibrary';
import BookCard, { BookCardSkeleton } from './BookCard';
import BookRow, { BookRowSkeleton } from './BookRow';
import './BookCard.css';

export type ViewMode = 'grid' | 'list';

interface BookGridProps {
  books: Book[];
  view?: ViewMode;
  /** Number of skeleton placeholders to append while loading. */
  loadingCount?: number;
  ranked?: boolean;
  renderExtra?: (book: Book, index: number) => ReactNode;
  /** Restrict a grid to one row of N columns on wide screens (Discover rails). */
  compact?: boolean;
}

export default function BookGrid({ books, view = 'grid', loadingCount = 0, ranked, renderExtra, compact }: BookGridProps) {
  const skeletons = Array.from({ length: loadingCount }, (_, i) => i);

  if (view === 'list') {
    return (
      <div className="bookList">
        {books.map((book, i) => (
          <BookRow key={book.id} book={book} rank={ranked ? i + 1 : undefined} extra={renderExtra?.(book, i)} />
        ))}
        {skeletons.map((i) => <BookRowSkeleton key={`s${i}`} />)}
      </div>
    );
  }

  return (
    <div className={`bookGrid ${compact ? 'bookGridCompact' : ''}`}>
      {books.map((book, i) => (
        <BookCard key={book.id} book={book} rank={ranked ? i + 1 : undefined} extra={renderExtra?.(book, i)} />
      ))}
      {skeletons.map((i) => <BookCardSkeleton key={`s${i}`} />)}
    </div>
  );
}
