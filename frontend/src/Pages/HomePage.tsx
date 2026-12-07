import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, Backpack, Brain, Briefcase, Castle, ChefHat, Compass, Feather, FlaskConical, Flower2, Ghost,
  Hourglass, Landmark, Laugh, Lightbulb, Music, NotebookPen, Palette, PanelsTopLeft, PenLine, Plane, Rocket,
  ScrollText, Search, Sprout, Sun, ToyBrick, TrendingUp, UserRound, Vote, WandSparkles, Zap, type LucideIcon,
} from 'lucide-react';
import { DEFAULT_SEARCH, getTrending, searchBooks, type SearchParams } from '../api/openLibrary';
import { GENRE_GROUPS, SPOTLIGHT_GENRES } from '../api/catalog';
import { useLibrary } from '../store/library';
import BookRail from '../Components/BookRail/BookRail';
import BookGrid from '../Components/BookCard/BookGrid';
import { InstallBanner } from '../Components/Install/Install';
import { useDocumentTitle } from '../hooks';
import './HomePage.css';

function browseLink(p: Partial<SearchParams>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) sp.set(k, String(v));
  return `/browse?${sp}`;
}

const thisYear = new Date().getFullYear();

// Genres are told apart by icon, not color: color is reserved for reading status.
const GENRE_ICONS: Record<string, LucideIcon> = {
  Fantasy: WandSparkles, 'Science Fiction': Rocket, Mystery: Search, Thriller: Zap, Romance: Flower2,
  Horror: Ghost, 'Historical Fiction': Castle, 'Literary Fiction': Feather, Classics: Landmark,
  Adventure: Compass, Humor: Laugh, 'Short Stories': ScrollText, 'Young Adult': Backpack, Children: ToyBrick,
  'Graphic Novels': PanelsTopLeft, Poetry: PenLine, Biography: UserRound, Memoir: NotebookPen,
  History: Hourglass, Science: FlaskConical, Philosophy: Lightbulb, Psychology: Brain, 'Self-Help': Sprout,
  Business: Briefcase, Economics: TrendingUp, Politics: Vote, Religion: Sun, Art: Palette, Music,
  Cooking: ChefHat, Travel: Plane, Health: Activity,
};

const SUGGESTIONS = ['Project Hail Mary', 'Ursula K. Le Guin', 'Stoicism', 'The Name of the Wind', 'Agatha Christie'];

export default function HomePage() {
  useDocumentTitle(undefined);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const entries = useLibrary((s) => s.entries);
  const books = useLibrary((s) => s.books);
  const name = useLibrary((s) => s.profile.name);

  const reading = useMemo(
    () => Object.values(entries)
      .filter((e) => e.status === 'reading')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((e) => books[e.bookId])
      .filter(Boolean),
    [entries, books],
  );

  function submit(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) navigate(browseLink({ q: query.trim() }));
  }

  return (
    <>
      <section className="hero">
        <div className="heroInner">
          <h1 className="heroTitle">
            {Object.keys(entries).length > 0 && name !== 'Reader' ? (
              <>Welcome back, <em>{name}.</em></>
            ) : (
              <>Discover your <em>next read.</em></>
            )}
          </h1>
          <p className="heroSubtitle">
            Search millions of books, track what you're reading and build lists, all saved on this device.
          </p>
          <form className="heroSearch" onSubmit={submit} role="search">
            <Search size={20} className="heroSearchIcon" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, author or topic"
              aria-label="Search books"
            />
            <button className="btn btnPrimary" type="submit">Search</button>
          </form>
          <div className="heroSuggestions">
            <span>Try:</span>
            {SUGGESTIONS.map((s) => (
              <Link key={s} to={browseLink({ q: s })}>{s}</Link>
            ))}
          </div>
        </div>
      </section>

      <div className="page homePage">
        <InstallBanner />

        {reading.length > 0 && (
          <section className="section">
            <div className="sectionHeader">
              <h2 className="sectionTitle">Continue reading</h2>
              <Link to="/library?status=reading" className="sectionLink">View all</Link>
            </div>
            <BookGrid books={reading.slice(0, 6)} compact />
          </section>
        )}

        <BookRail
          title="Trending this week"
          loadKey="trending-weekly"
          load={(signal) => getTrending('weekly', 12, signal)}
          viewAllTo="/trending"
        />
        <BookRail
          title="Popular this year"
          loadKey="popular-year"
          load={(signal) => getTrending('yearly', 12, signal)}
          viewAllTo="/trending?period=yearly"
        />
        <BookRail
          title="All-time top rated"
          loadKey="top-rated"
          load={async (signal) => (await searchBooks({ ...DEFAULT_SEARCH, sort: 'rating' }, 0, 12, signal)).books}
          viewAllTo={browseLink({ sort: 'rating' })}
          ranked
        />
        <BookRail
          title="New & noteworthy"
          loadKey="new"
          load={async (signal) => (await searchBooks(
            { ...DEFAULT_SEARCH, era: '2020s', sort: 'popular' }, 0, 12, signal,
          )).books.filter((b) => !b.year || b.year >= thisYear - 4)}
          viewAllTo={browseLink({ era: '2020s', sort: 'popular' })}
        />

        {SPOTLIGHT_GENRES.map((genre) => (
          <BookRail
            key={genre}
            title={`Popular in ${genre}`}
            loadKey={`genre-${genre}`}
            load={async (signal) => (await searchBooks({ ...DEFAULT_SEARCH, genre, sort: 'popular' }, 0, 12, signal)).books}
            viewAllTo={browseLink({ genre, sort: 'popular' })}
          />
        ))}

        <section className="section">
          <div className="sectionHeader">
            <h2 className="sectionTitle">Explore genres</h2>
            <Link to="/browse" className="sectionLink">Browse everything</Link>
          </div>
          {GENRE_GROUPS.map((group) => (
            <div key={group.label} className="genreGroup">
              <h3 className="genreGroupTitle">{group.label}</h3>
              <div className="genreGrid">
                {group.genres.map((g) => {
                  const Icon = GENRE_ICONS[g] ?? Feather;
                  return (
                    <Link key={g} to={browseLink({ genre: g, sort: 'popular' })} className="genreTile">
                      <Icon size={18} aria-hidden="true" />
                      <span>{g}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
