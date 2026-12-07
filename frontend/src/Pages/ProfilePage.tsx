import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Heart, ListOrdered, Pencil, Star, Target, Trash2, Upload } from 'lucide-react';
import {
  STATUSES, clearLibrary, exportLibrary, importLibrary, updateProfile, useLibrary,
  type Activity,
} from '../store/library';
import BookCover from '../Components/ui/BookCover';
import { InstallPanel } from '../Components/Install/Install';
import Modal from '../Components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks';
import './ProfilePage.css';

function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

const thisYear = new Date().getFullYear();

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export default function ProfilePage() {
  const entries = useLibrary((s) => s.entries);
  const books = useLibrary((s) => s.books);
  const favorites = useLibrary((s) => s.favorites);
  const lists = useLibrary((s) => s.lists);
  const activity = useLibrary((s) => s.activity);
  const profile = useLibrary((s) => s.profile);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  useDocumentTitle('Profile');

  const stats = useMemo(() => {
    const all = Object.values(entries);
    const completed = all.filter((e) => e.status === 'completed');
    const scored = all.filter((e) => e.score > 0);
    const pagesRead = all.reduce((sum, e) => sum + (e.status === 'completed' ? e.totalPages || e.progress : e.progress), 0);
    const finishedThisYear = completed.filter((e) => e.finishedAt.startsWith(String(thisYear))).length;

    const byStatus = STATUSES.map((s) => ({ ...s, count: all.filter((e) => e.status === s.id).length }));

    const scoreDist = Array.from({ length: 10 }, (_, i) => scored.filter((e) => e.score === i + 1).length);

    const tally = (keys: string[][]) => {
      const m = new Map<string, number>();
      keys.flat().forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
      return [...m.entries()].sort((a, b) => b[1] - a[1]);
    };
    const genres = tally(all.map((e) => (books[e.bookId]?.subjects ?? []).slice(0, 5).filter((s) => s.length < 28)));
    const authors = tally(all.map((e) => (books[e.bookId]?.authors ?? []).slice(0, 1)));

    const years = new Map<number, number>();
    completed.forEach((e) => {
      const y = Number(e.finishedAt.slice(0, 4));
      if (y) years.set(y, (years.get(y) ?? 0) + 1);
    });
    const perYear = [...years.entries()].sort((a, b) => a[0] - b[0]).slice(-8);

    return {
      total: all.length,
      completed: completed.length,
      pagesRead,
      meanScore: scored.length ? scored.reduce((s, e) => s + e.score, 0) / scored.length : 0,
      finishedThisYear,
      byStatus,
      scoreDist,
      genres: genres.slice(0, 10),
      authors: authors.slice(0, 6),
      perYear,
    };
  }, [entries, books]);

  const goalPct = profile.yearlyGoal ? Math.min(100, Math.round((stats.finishedThisYear / profile.yearlyGoal) * 100)) : 0;
  const scoreMax = Math.max(1, ...stats.scoreDist);
  const yearMax = Math.max(1, ...stats.perYear.map(([, n]) => n));
  const favoriteBooks = favorites.slice(0, 6).map((id) => books[id]).filter(Boolean);

  function handleExport() {
    const blob = new Blob([exportLibrary()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `litscout-library-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Library exported');
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    try {
      importLibrary(await file.text());
      toast('Library imported');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Import failed');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <div className="page">
      <div className="profileHeader panel">
        <div className="profileAvatar">{profile.name.trim().charAt(0).toUpperCase() || '?'}</div>
        <div className="profileHeaderText">
          <h1 className="pageTitle">{profile.name}</h1>
          <p className="muted">
            {plural(stats.total, 'book')} tracked · {plural(favorites.length, 'favorite')} · {plural(lists.length, 'list')}
          </p>
        </div>
        <button className="btn btnSecondary btnSm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit profile</button>
      </div>

      <div className="statTiles">
        <StatTile label="Books completed" value={stats.completed} />
        <StatTile label="Pages read" value={stats.pagesRead.toLocaleString()} />
        <StatTile label="Mean score" value={stats.meanScore ? stats.meanScore.toFixed(1) : '—'} />
        <StatTile label="Favorites" value={favorites.length} />
      </div>

      <div className="profileGrid">
        <div className="profileCol">
          <section className="panel goalPanel">
            <div className="panelTitle"><Target size={16} /> {thisYear} reading goal</div>
            <div className="goalNumbers">
              <strong>{stats.finishedThisYear}</strong>
              <span className="muted">of {profile.yearlyGoal} books</span>
            </div>
            <div className="progressTrack goalTrack"><div className="progressFill progressDone" style={{ width: `${goalPct}%` }} /></div>
            <p className="muted goalHint">
              {stats.finishedThisYear >= profile.yearlyGoal
                ? 'Goal reached. Nicely done!'
                : `${profile.yearlyGoal - stats.finishedThisYear} to go. Mark books “Completed” to count them.`}
            </p>
          </section>

          <section className="panel">
            <div className="panelTitle">Status distribution</div>
            {stats.total === 0 ? (
              <p className="muted">Add books to your library to see stats.</p>
            ) : (
              <>
                <div className="statusBar">
                  {stats.byStatus.filter((s) => s.count > 0).map((s) => (
                    <span key={s.id} style={{ flex: s.count, background: s.color }} title={`${s.label}: ${s.count}`} />
                  ))}
                </div>
                <div className="statusLegend">
                  {stats.byStatus.map((s) => (
                    <Link key={s.id} to={`/library?status=${s.id}`} className="legendItem">
                      <span className="statusDot" style={{ background: s.color }} />
                      {s.label} <strong>{s.count}</strong>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel">
            <div className="panelTitle"><Star size={16} /> Score distribution</div>
            <div className="barChart scoreChart">
              {stats.scoreDist.map((n, i) => (
                <div key={i} className="barCol" title={`${i + 1}/10: ${n}`}>
                  <span className="barValue">{n || ''}</span>
                  <div className={n ? 'bar' : 'bar barEmpty'} style={{ height: `${(n / scoreMax) * 100}%` }} />
                  <span className="barLabel">{i + 1}</span>
                </div>
              ))}
            </div>
          </section>

          {stats.perYear.length > 0 && (
            <section className="panel">
              <div className="panelTitle">Books finished per year</div>
              <div className="barChart yearChart">
                {stats.perYear.map(([year, n]) => (
                  <div key={year} className="barCol" title={`${year}: ${n}`}>
                    <span className="barValue">{n}</span>
                    <div className="bar" style={{ height: `${(n / yearMax) * 100}%` }} />
                    <span className="barLabel">’{String(year).slice(2)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="profileCol">
          {favoriteBooks.length > 0 && (
            <section className="panel">
              <div className="panelTitle panelTitleRow">
                <span><Heart size={16} /> Favorites</span>
                <Link to="/library?status=favorites" className="sectionLink">View all</Link>
              </div>
              <div className="favStrip">
                {favoriteBooks.map((b) => (
                  <Link key={b.id} to={`/book/${b.id}`} title={b.title}>
                    <BookCover coverId={b.coverId} title={b.title} size="S" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {stats.genres.length > 0 && (
            <section className="panel">
              <div className="panelTitle">Top subjects</div>
              <div className="chipRow">
                {stats.genres.map(([g, n]) => (
                  <Link key={g} to={`/browse?genre=${encodeURIComponent(g)}&sort=popular`} className="chip">
                    {g} <span className="muted">{n}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {stats.authors.length > 0 && (
            <section className="panel">
              <div className="panelTitle">Most-read authors</div>
              <ol className="authorRank">
                {stats.authors.map(([a, n]) => (
                  <li key={a}>
                    <Link to={`/browse?q=${encodeURIComponent(a)}&mode=author&sort=popular`}>{a}</Link>
                    <span className="muted">{n} {n === 1 ? 'book' : 'books'}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="panel">
            <div className="panelTitle">Recent activity</div>
            {activity.length === 0 ? (
              <p className="muted">Your reading activity will show up here.</p>
            ) : (
              <ul className="activityFeed">
                {activity.slice(0, 15).map((a) => <ActivityItem key={a.id} a={a} />)}
              </ul>
            )}
          </section>

          <section className="panel">
            <div className="panelTitle">Your data</div>
            <p className="muted dataHint">
              Everything is stored in this browser. Export a backup to move it to another device or browser.
            </p>
            <div className="dataButtons">
              <button className="btn btnSecondary btnSm" onClick={handleExport}><Download size={14} /> Export backup</button>
              <button className="btn btnSecondary btnSm" onClick={() => fileRef.current?.click()}><Upload size={14} /> Import backup</button>
              <button className="btn btnDanger btnSm" onClick={() => setConfirmClear(true)}><Trash2 size={14} /> Clear all</button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => handleImport(e.target.files?.[0])}
              />
            </div>
          </section>

          <InstallPanel />
        </div>
      </div>

      {editing && <ProfileModal onClose={() => setEditing(false)} />}

      {confirmClear && (
        <Modal
          open
          onClose={() => setConfirmClear(false)}
          title="Clear all data?"
          size="sm"
          footer={
            <>
              <button className="btn btnSecondary" onClick={() => setConfirmClear(false)}>Cancel</button>
              <button
                className="btn btnDanger"
                onClick={() => {
                  clearLibrary();
                  setConfirmClear(false);
                  toast('Library cleared');
                }}
              >
                Delete everything
              </button>
            </>
          }
        >
          <p>This permanently removes your library, favorites, lists and activity from this browser. Consider exporting a backup first.</p>
        </Modal>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="statTile panel">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function ActivityItem({ a }: { a: Activity }) {
  const book = useLibrary((s) => (a.bookId ? s.books[a.bookId] : undefined));
  const list = useLibrary((s) => (a.listId ? s.lists.find((l) => l.id === a.listId) : undefined));
  return (
    <li className="activityItem">
      {book ? (
        <Link to={`/book/${book.id}`} className="activityCover"><BookCover coverId={book.coverId} title={book.title} size="S" /></Link>
      ) : (
        <span className="activityCover activityIcon"><ListOrdered size={18} /></span>
      )}
      <div className="activityText">
        <span>
          {a.text}
          {book && <> · <Link to={`/book/${book.id}`}>{book.title}</Link></>}
          {!book && list && <> · <Link to={`/lists/${list.id}`}>open</Link></>}
        </span>
        <span className="muted">{timeAgo(a.at)}</span>
      </div>
    </li>
  );
}

function ProfileModal({ onClose }: { onClose: () => void }) {
  const profile = useLibrary((s) => s.profile);
  const [name, setName] = useState(profile.name);
  const [goal, setGoal] = useState(String(profile.yearlyGoal));

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit profile"
      size="sm"
      footer={
        <>
          <button className="btn btnSecondary" onClick={onClose}>Cancel</button>
          <button
            className="btn btnPrimary"
            onClick={() => {
              updateProfile({ name: name.trim() || 'Reader', yearlyGoal: Math.max(1, Math.min(1000, Number(goal) || 12)) });
              onClose();
            }}
          >
            Save
          </button>
        </>
      }
    >
      <div className="listForm">
        <label className="field">
          <span className="fieldLabel">Display name</span>
          <input className="input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span className="fieldLabel">Books to read in {thisYear}</span>
          <input className="input" type="number" min={1} max={1000} value={goal} onChange={(e) => setGoal(e.target.value)} />
        </label>
      </div>
    </Modal>
  );
}
