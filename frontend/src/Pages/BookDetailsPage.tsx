import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { BookX, ExternalLink, Heart, ListPlus, Pencil, Quote } from 'lucide-react';
import {
  DEFAULT_SEARCH, coverUrl, getAuthorWorks, getWork, openLibraryUrl, searchBooks, type Book,
} from '../api/openLibrary';
import { languageName, matchGenre } from '../api/catalog';
import { statusInfo, useLibrary } from '../store/library';
import { useBookActions } from '../context/BookActionsContext';
import { useAsync, useDocumentTitle } from '../hooks';
import BookCover from '../Components/ui/BookCover';
import { Stars } from '../Components/ui/StarRating';
import StatusMenu from '../Components/StatusMenu/StatusMenu';
import BookRail from '../Components/BookRail/BookRail';
import './BookDetailsPage.css';

const EBOOK_LABEL: Record<string, string> = {
  public: 'Free to read',
  borrowable: 'Borrowable',
  printdisabled: 'Print-disabled access',
  no_ebook: 'Not available',
};

function formatDate(iso: string): string {
  return iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

export default function BookDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { data: work, loading, error, retry } = useAsync((signal) => getWork(id, signal), [id]);
  const entry = useLibrary((s) => s.entries[id]);
  const favorite = useLibrary((s) => s.favorites.includes(id));
  const listCount = useLibrary((s) => s.lists.filter((l) => l.bookIds.includes(id)).length);
  const { toggleFavorite, openEditor, openListPicker } = useBookActions();
  const [expanded, setExpanded] = useState(false);

  useDocumentTitle(work?.book.title);

  if (loading) return <DetailsSkeleton />;

  if (error || !work) {
    return (
      <div className="page">
        <div className="emptyState">
          <BookX size={40} />
          <h3>{error ? "Couldn't load this book" : 'Book not found'}</h3>
          <p>{error ? 'Open Library may be busy. Please try again.' : 'This work may have been merged or removed from Open Library.'}</p>
          {error ? <button className="btn btnPrimary" onClick={retry}>Retry</button> : <Link to="/browse" className="btn btnPrimary">Browse books</Link>}
        </div>
      </div>
    );
  }

  // A merged work resolves to its new id; move the URL there so library entries line up.
  if (work.book.id !== id) return <Navigate to={`/book/${work.book.id}`} replace />;

  const { book } = work;
  const status = entry ? statusInfo(entry.status) : null;
  const longDescription = work.description.length > 700;
  const rating = work.ratings?.average ?? book.rating;
  const ratingCount = work.ratings?.count ?? book.ratingCount ?? 0;
  const shelves = work.shelves;
  const ratingMax = work.ratings ? Math.max(1, ...Object.values(work.ratings.counts)) : 1;
  const pct = entry?.totalPages ? Math.round((entry.progress / entry.totalPages) * 100) : 0;
  const firstSubject = matchGenre(work.subjects) ?? matchGenre(book.subjects ?? [])
    ?? work.subjects.find((s) => s.length < 30 && !s.includes('(')) ?? work.subjects[0];
  const specificSubject = work.subjects.find((s) =>
    s.toLowerCase() !== firstSubject?.toLowerCase() && s.length < 30 && !/[(,]/.test(s) && !/^(fiction|literature|novels?)$/i.test(s));

  return (
    <div className="details">
      <div className="detailsBanner">
        {book.coverId && <div className="detailsBannerBg" style={{ backgroundImage: `url(${coverUrl(book.coverId, 'M')})` }} />}
      </div>

      <div className="detailsHeader">
        <div className="detailsHeaderInner">
          <div className="detailsCoverCol">
            <BookCover coverId={book.coverId} title={book.title} size="L" className="detailsCover" eager />
            <div className="detailsActions">
              <StatusMenu book={book} />
              <button
                className={`iconBtn detailsFav ${favorite ? 'isFav' : ''}`}
                onClick={() => toggleFavorite(book)}
                aria-pressed={favorite}
                aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                title={favorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Heart size={20} />
              </button>
            </div>
          </div>

          <div className="detailsHeaderText">
            <h1 className="detailsTitle">{book.title}</h1>
            {book.authors.length > 0 && (
              <p className="detailsAuthors">
                by{' '}
                {book.authors.slice(0, 4).map((name, i) => (
                  <span key={`${name}-${i}`}>
                    {i > 0 && ', '}
                    {book.authorKeys[i] ? <Link to={`/author/${book.authorKeys[i]}`}>{name}</Link> : name}
                  </span>
                ))}
              </p>
            )}
            <div className="detailsQuickStats">
              {rating ? (
                <span className="quickStat">
                  <Stars score={rating * 2} size={16} />
                  <strong>{rating.toFixed(2)}</strong>
                  <span className="muted">({ratingCount.toLocaleString()})</span>
                </span>
              ) : null}
              {book.year && <span className="quickStat">{book.year}</span>}
              {book.pages && <span className="quickStat">{book.pages} pages</span>}
              {shelves && shelves.want_to_read > 0 && (
                <span className="quickStat">{shelves.want_to_read.toLocaleString()} want to read</span>
              )}
            </div>
            {work.description ? (
              <div className={`detailsDescription ${longDescription && !expanded ? 'clamped' : ''}`}>
                {work.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
              </div>
            ) : (
              <p className="detailsDescription muted">No description available for this book yet.</p>
            )}
            {longDescription && (
              <button className="readMore" onClick={() => setExpanded((e) => !e)}>
                {expanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="page detailsBody">
        <aside className="detailsSidebar">
          {entry && status && (
            <div className="panel entryPanel" style={{ ['--status' as string]: status.color }}>
              <div className="entryPanelHead">
                <span className="entryStatus"><span className="statusDot" style={{ background: status.color }} />{status.label}</span>
                <button className="iconBtn" onClick={() => openEditor(book)} aria-label="Edit entry"><Pencil size={16} /></button>
              </div>
              {entry.score > 0 && <div className="entryRow"><Stars score={entry.score} size={15} /> <strong>{entry.score}/10</strong></div>}
              {entry.totalPages > 0 && (
                <div className="entryRow entryProgress">
                  <div className="progressTrack"><div className="progressFill" style={{ width: `${pct}%` }} /></div>
                  <span>{entry.progress}/{entry.totalPages}</span>
                </div>
              )}
              {entry.startedAt && <div className="entryRow muted">Started {formatDate(entry.startedAt)}</div>}
              {entry.finishedAt && <div className="entryRow muted">Finished {formatDate(entry.finishedAt)}</div>}
              {entry.rereads > 0 && <div className="entryRow muted">Reread {entry.rereads}×</div>}
              {entry.notes && <p className="entryNotes">{entry.notes}</p>}
            </div>
          )}

          <div className="panel infoPanel">
            <InfoRow label="First published" value={book.year} />
            <InfoRow label="Pages (median)" value={book.pages} />
            <InfoRow label="Editions" value={book.editions?.toLocaleString()} />
            <InfoRow label="Ebook" value={book.ebook ? EBOOK_LABEL[book.ebook] : undefined} />
            <InfoRow
              label="Languages"
              value={book.languages?.length ? book.languages.slice(0, 6).map(languageName).join(', ') + (book.languages.length > 6 ? ` +${book.languages.length - 6}` : '') : undefined}
            />
            {shelves && (
              <>
                <InfoRow label="Reading now" value={shelves.currently_reading ? shelves.currently_reading.toLocaleString() : undefined} />
                <InfoRow label="Have read" value={shelves.already_read ? shelves.already_read.toLocaleString() : undefined} />
              </>
            )}
            <InfoRow label="In your lists" value={listCount ? `${listCount} ${listCount === 1 ? 'list' : 'lists'}` : undefined} />
          </div>

          <div className="sidebarButtons">
            <button className="btn btnSecondary" onClick={() => openListPicker(book)}>
              <ListPlus size={16} /> Add to list
            </button>
            <a className="btn btnGhost" href={openLibraryUrl(`/works/${book.id}`)} target="_blank" rel="noreferrer">
              <ExternalLink size={16} /> View on Open Library
            </a>
          </div>
        </aside>

        <div className="detailsMain">
          {work.firstSentence && (
            <blockquote className="panel firstSentence">
              <Quote size={20} />
              <p>{work.firstSentence}</p>
              <span className="muted">First sentence</span>
            </blockquote>
          )}

          {work.subjects.length > 0 && (
            <TagSection title="Subjects" tags={work.subjects} />
          )}
          {work.people.length > 0 && <TagSection title="Characters" tags={work.people} />}
          {work.places.length > 0 && <TagSection title="Places" tags={work.places} />}
          {work.times.length > 0 && <TagSection title="Time periods" tags={work.times} />}

          {work.ratings && work.ratings.count > 0 && (
            <section className="section">
              <h2 className="sectionTitle" style={{ marginBottom: '0.9rem' }}>Rating distribution</h2>
              <div className="panel ratingDist">
                {[5, 4, 3, 2, 1].map((star) => {
                  const n = work.ratings!.counts[String(star)] ?? 0;
                  return (
                    <div key={star} className="ratingDistRow">
                      <span>{star}★</span>
                      <div className="progressTrack"><div className="progressFill" style={{ width: `${(n / ratingMax) * 100}%` }} /></div>
                      <span className="muted">{n.toLocaleString()}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {book.authorKeys[0] && (
            <BookRail
              title={`More by ${book.authors[0] ?? 'this author'}`}
              loadKey={`author-${book.authorKeys[0]}-${book.id}`}
              load={async (signal) => (await getAuthorWorks(book.authorKeys[0], 12, signal)).books.filter((b) => b.id !== book.id)}
              viewAllTo={`/author/${book.authorKeys[0]}`}
            />
          )}
          {firstSubject && (
            <BookRail
              title="You might also like"
              loadKey={`similar-${book.id}`}
              load={async (signal) => {
                const others = (books: Book[]) =>
                  books.filter((b) => b.id !== book.id && !b.authorKeys.some((k) => book.authorKeys.includes(k)));
                // A broad genre alone is dominated by mega-bestsellers; pair it with a more specific subject first.
                if (specificSubject) {
                  const narrow = others((await searchBooks(
                    { ...DEFAULT_SEARCH, q: specificSubject, mode: 'subject', genre: firstSubject, sort: 'popular' }, 0, 18, signal,
                  )).books);
                  if (narrow.length >= 6) return narrow;
                }
                return others((await searchBooks({ ...DEFAULT_SEARCH, genre: firstSubject, sort: 'popular' }, 0, 18, signal)).books);
              }}
              viewAllTo={`/browse?genre=${encodeURIComponent(firstSubject)}&sort=popular`}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string | number | undefined }) {
  if (value === undefined || value === '') return null;
  return (
    <div className="infoRow">
      <span className="infoLabel">{label}</span>
      <span className="infoValue">{value}</span>
    </div>
  );
}

function TagSection({ title, tags }: { title: string; tags: string[] }) {
  return (
    <section className="section">
      <h2 className="sectionTitle" style={{ marginBottom: '0.9rem' }}>{title}</h2>
      <div className="chipRow">
        {tags.map((t) => (
          <Link key={t} className="chip" to={`/browse?genre=${encodeURIComponent(t)}&sort=popular`}>{t}</Link>
        ))}
      </div>
    </section>
  );
}

function DetailsSkeleton() {
  return (
    <div className="details" aria-busy="true">
      <div className="detailsBanner" />
      <div className="detailsHeader">
        <div className="detailsHeaderInner">
          <div className="detailsCoverCol"><div className="skeleton detailsCover" style={{ aspectRatio: '2 / 3' }} /></div>
          <div className="detailsHeaderText">
            <div className="skeleton" style={{ height: 32, width: '60%' }} />
            <div className="skeleton" style={{ height: 16, width: '30%', marginTop: 14 }} />
            <div className="skeleton" style={{ height: 14, width: '95%', marginTop: 28 }} />
            <div className="skeleton" style={{ height: 14, width: '90%', marginTop: 10 }} />
            <div className="skeleton" style={{ height: 14, width: '70%', marginTop: 10 }} />
          </div>
        </div>
      </div>
    </div>
  );
}
