import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ExternalLink, UserX } from 'lucide-react';
import { authorPhotoUrl, getAuthor, getAuthorWorks, openLibraryUrl } from '../api/openLibrary';
import { useAsync, useDocumentTitle, useStoredState } from '../hooks';
import BookGrid, { type ViewMode } from '../Components/BookCard/BookGrid';
import './AuthorPage.css';

export default function AuthorPage() {
  const { id = '' } = useParams<{ id: string }>();
  const author = useAsync((signal) => getAuthor(id, signal), [id]);
  const works = useAsync((signal) => getAuthorWorks(id, 48, signal), [id]);
  const [view, setView] = useStoredState<ViewMode>('litscout:view', 'grid');
  const [expanded, setExpanded] = useState(false);
  const [photoFailedFor, setPhotoFailedFor] = useState('');
  const photoFailed = photoFailedFor === id;
  const a = author.data;

  useDocumentTitle(a?.name);

  if (!author.loading && !a) {
    return (
      <div className="page">
        <div className="emptyState">
          <UserX size={40} />
          <h3>{author.error ? "Couldn't load this author" : 'Author not found'}</h3>
          {author.error && <button className="btn btnPrimary" onClick={author.retry}>Retry</button>}
          <Link to="/browse" className="btn btnSecondary">Browse books</Link>
        </div>
      </div>
    );
  }

  const life = a && (a.birthDate || a.deathDate) ? `${a.birthDate ?? '?'} – ${a.deathDate ?? ''}`.trim() : '';
  const longBio = (a?.bio.length ?? 0) > 600;
  const total = works.data?.total ?? 0;

  return (
    <div className="page">
      <div className="authorHeader panel">
        {a && a.hasPhoto && !photoFailed ? (
          <img className="authorPhoto" src={authorPhotoUrl(id, 'L')} alt={a.name} onError={() => setPhotoFailedFor(id)} />
        ) : (
          <div className="authorPhoto authorInitials" aria-hidden="true">
            {a?.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('') ?? ''}
          </div>
        )}
        <div className="authorText">
          {author.loading ? (
            <>
              <div className="skeleton" style={{ height: 30, width: '40%' }} />
              <div className="skeleton" style={{ height: 14, width: '80%', marginTop: 20 }} />
              <div className="skeleton" style={{ height: 14, width: '70%', marginTop: 10 }} />
            </>
          ) : a && (
            <>
              <h1 className="pageTitle">{a.name}</h1>
              {life && <p className="muted authorLife">{life}</p>}
              {a.bio ? (
                <>
                  <div className={`authorBio ${longBio && !expanded ? 'clamped' : ''}`}>
                    {a.bio.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
                  </div>
                  {longBio && (
                    <button className="readMore" onClick={() => setExpanded((e) => !e)}>
                      {expanded ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </>
              ) : (
                <p className="muted authorBio">No biography available.</p>
              )}
              <div className="authorLinks">
                <a className="btn btnSecondary btnSm" href={openLibraryUrl(`/authors/${id}`)} target="_blank" rel="noreferrer">
                  <ExternalLink size={14} /> Open Library
                </a>
                {a.wikipedia && (
                  <a className="btn btnSecondary btnSm" href={a.wikipedia} target="_blank" rel="noreferrer">
                    <ExternalLink size={14} /> Wikipedia
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <section className="section" style={{ marginTop: '2rem' }}>
        <div className="sectionHeader">
          <h2 className="sectionTitle">
            Works {total > 0 && <span className="muted">· {total.toLocaleString()}</span>}
          </h2>
          <div className="viewToggle">
            <button className={`btn btnGhost btnSm ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')} aria-pressed={view === 'grid'}>Grid</button>
            <button className={`btn btnGhost btnSm ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')} aria-pressed={view === 'list'}>List</button>
          </div>
        </div>
        {works.error ? (
          <div className="emptyState">
            <p>Couldn't load works.</p>
            <button className="btn btnSecondary" onClick={works.retry}>Retry</button>
          </div>
        ) : (
          <BookGrid books={works.data?.books ?? []} view={view} loadingCount={works.loading ? 12 : 0} />
        )}
        {a && total > 48 && (
          <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
            <Link className="btn btnSecondary" to={`/browse?q=${encodeURIComponent(a.name)}&mode=author&sort=popular`}>
              See all {total.toLocaleString()} works
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
