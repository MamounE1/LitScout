# LitScout

LitScout is a book discovery and reading tracker built with React and TypeScript. Search millions of books from the Open Library catalog, track what you're reading, score what you finish, and organize books into your own lists. No account needed: your library is saved in your browser.

Try the live app: [LitScout Live Demo](https://litscout.netlify.app/)

---

## Features

### Discover
- **Home page** with sections for books trending this week, popular this year, all-time top rated, recent releases and genre highlights, plus a shortcut to every genre.
- **Trending** page ranked by day, week, month, year or all time.
- **Author pages** with photo, biography, life dates and the author's most-read works.

### Search & filters
- Search **everything**, or only the **title**, **author** or **subject**.
- Filter by **genre** (32 genres), **publication era**, **language** (16 languages), **length** (short / medium / long) and **availability** (readable online, or free and public domain).
- Sort by relevance, popularity, top rated, newest, oldest, most editions, title, or a random "surprise me".
- Each active filter shows as a chip you can click to remove. Filters are saved in the URL, so searches can be bookmarked and shared, and the back button works as expected.
- Results load as you scroll, in a **grid** or **list** view. Coming back to the results page keeps your place.
- Press **`/`** anywhere to jump to search.

### Book pages
- Cover banner, description, community rating with a breakdown by star, reader counts, editions, languages and ebook availability.
- Clickable subject, character, place and time-period tags that open a matching search.
- "More by this author" and "You might also like" recommendations.

### Your library (saved on this device)
- **Reading statuses:** Reading, Plan to Read, Completed, Paused, Dropped. Set one from any book cover in one click.
- **Library entries:** a score out of 10 (half-star input), pages read with a progress bar, start and finish dates, number of rereads, and private notes.
- **Favorites:** tap the heart on any book.
- **Custom lists:** create, rename and delete lists, reorder books, and export a list as Markdown.
- **Library page:** tabs for each status and for favorites, a text filter, several sort orders, and grid or list view.
- **Profile:** a yearly reading goal, stats (books completed, pages read, average score, books by status, score breakdown, books per year, top subjects and authors) and a recent-activity feed.
- **Backups:** export your whole library to a JSON file and import it on another device or browser.
- Most destructive actions show a toast with **Undo**.

### Polish
- Light and dark themes. The app follows your system setting until you choose one.
- **Installable app:** add LitScout to your home screen (Install button on Home and Profile; on iPhone, Share → Add to Home Screen). It opens full screen, and pages you have visited load offline.
- Built for phones: bottom tab bar, bottom-sheet menus and filters, swipeable rows, 44px touch targets, no zoom-on-focus, and safe-area support for notched screens.
- Loading placeholders, empty and error states with retry buttons, keyboard-accessible menus and dialogs, and support for reduced-motion settings.

---

## How data is stored

LitScout runs entirely in the browser.

| Data | Where it lives |
| --- | --- |
| Book catalog, covers, ratings, authors | [Open Library API](https://openlibrary.org/developers/api) (public, no API key) |
| Library, favorites, lists, profile, activity | `localStorage` key `litscout:library` (see `frontend/src/store/library.ts`) |
| Theme and view preferences | `localStorage` |

Because data is saved per browser, use **Profile → Export backup** to move it to another device or browser.

Accounts are switched off for now: the **Sign In** button is disabled. The Firebase setup (`frontend/src/lib/firebase.ts`, `frontend/src/context/AuthContext.tsx`, `firestore.rules`) is kept in the repo for when accounts and cross-device sync come back. The older FastAPI + Supabase backend is commented out in `backend/` (see [backend/README.md](backend/README.md)).

---

## Project structure

```
LitScout/
├── frontend/                 # React + Vite + TypeScript app (deployed to Netlify)
│   ├── public/_redirects     # SPA fallback so deep links work on Netlify
│   └── src/
│       ├── api/              # Open Library client and genre/language lists
│       ├── store/            # Local library store (localStorage + cross-tab sync)
│       ├── context/          # Theme, toasts, book actions (editor / list picker)
│       ├── hooks/            # useAsync, useInView, useStoredState, …
│       ├── Components/       # Header, BookCard/Row/Grid, Filters, EntryEditor, ListPicker, ui/
│       └── Pages/            # Home, Browse, Trending, Book, Author, Library, Lists, Profile
├── backend/                  # Legacy FastAPI API (disabled, commented out)
└── firestore.rules           # Security rules for future Firebase sync
```

## Running locally

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
npm run lint
```

No environment variables are needed. The `VITE_FIREBASE_*` variables in `frontend/.env.example` are only used once accounts are re-enabled.

## Technologies

- **Frontend:** React 19, TypeScript, Vite, React Router, lucide-react icons, plain CSS with theme variables
- **Data:** Open Library Search, Works, Authors, Ratings, Bookshelves, Trending and Covers APIs
- **Storage:** Browser `localStorage`
- **Hosting:** Netlify

---

## Future improvements

- **Accounts & sync:** turn Firebase Auth back on and sync the local library to Firestore, so it follows you across devices.
- **Goodreads / StoryGraph import:** match books from their CSV exports to Open Library works.
- **Reading sessions:** log reading over time, with streaks and charts.
- **Sharing:** public links to lists and profiles.
- **Richer recommendations:** "readers who liked this also liked" from co-occurrence in users' lists.
