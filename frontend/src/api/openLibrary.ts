// Open Library client: https://openlibrary.org/developers/api
// All requests are anonymous and CORS-enabled, so the app needs no backend.

const BASE = 'https://openlibrary.org';
export const PAGE_SIZE = 24;

/** The app-wide book shape. A snapshot of it is stored in the local library. */
export interface Book {
  id: string;            // Open Library work id, e.g. "OL45804W"
  title: string;
  authors: string[];
  authorKeys: string[];
  coverId?: number;
  year?: number;
  pages?: number;
  rating?: number;       // 0–5 community average
  ratingCount?: number;
  editions?: number;
  readers?: number;      // reading-log count (want to read + reading + read)
  subjects?: string[];
  languages?: string[];
  ebook?: 'public' | 'borrowable' | 'printdisabled' | 'no_ebook';
}

interface SearchDoc {
  key: string;
  title: string;
  author_name?: string[];
  author_key?: string[];
  cover_i?: number;
  first_publish_year?: number;
  number_of_pages_median?: number;
  ratings_average?: number;
  ratings_count?: number;
  edition_count?: number;
  readinglog_count?: number;
  subject?: string[];
  language?: string[];
  ebook_access?: Book['ebook'];
}

const SEARCH_FIELDS = [
  'key', 'title', 'author_name', 'author_key', 'cover_i', 'first_publish_year',
  'number_of_pages_median', 'ratings_average', 'ratings_count', 'edition_count',
  'readinglog_count', 'subject', 'language', 'ebook_access',
].join(',');

export function workId(key: string): string {
  return key.replace('/works/', '');
}

// Open Library mixes machine tags and library metadata into subjects; keep the human ones.
const SUBJECT_NOISE = /[:=]|^(accessible book|protected daisy|in library|lending library|large type books|overdrive|internet archive wishlist|open library staff picks|reading level|nyt|new york times (reviewed|bestseller))/i;

export function cleanSubjects(subjects: string[] | undefined, limit = 24): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of subjects ?? []) {
    const s = raw.trim();
    const norm = s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    if (!s || s.length > 40 || SUBJECT_NOISE.test(s) || seen.has(norm)) continue;
    seen.add(norm);
    out.push(s);
    if (out.length >= limit) break;
  }
  return out;
}

function fromDoc(doc: SearchDoc): Book {
  return {
    id: workId(doc.key),
    title: doc.title || 'Untitled',
    authors: doc.author_name ?? [],
    authorKeys: doc.author_key ?? [],
    coverId: doc.cover_i,
    year: doc.first_publish_year,
    pages: doc.number_of_pages_median,
    rating: doc.ratings_average,
    ratingCount: doc.ratings_count,
    editions: doc.edition_count,
    readers: doc.readinglog_count,
    subjects: doc.subject ? cleanSubjects(doc.subject, 12) : undefined,
    languages: doc.language,
    ebook: doc.ebook_access,
  };
}

export function coverUrl(coverId: number | undefined, size: 'S' | 'M' | 'L' = 'M'): string | undefined {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : undefined;
}

export function authorPhotoUrl(authorKey: string, size: 'S' | 'M' | 'L' = 'M'): string {
  return `https://covers.openlibrary.org/a/olid/${authorKey}-${size}.jpg?default=false`;
}

// ---------------------------------------------------------------------------
// Fetch with a small in-memory cache so back-navigation and repeated rows are instant.

const cache = new Map<string, Promise<unknown>>();

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let pending = cache.get(url) as Promise<T> | undefined;
  if (!pending) {
    pending = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Open Library returned ${res.status}`);
      return res.json() as Promise<T>;
    });
    cache.set(url, pending);
    // Don't keep failures around.
    pending.catch(() => cache.delete(url));
  }
  if (!signal) return pending;
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    if (signal.aborted) return onAbort();
    signal.addEventListener('abort', onAbort, { once: true });
    pending!.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

// ---------------------------------------------------------------------------
// Search

export type SearchMode = 'all' | 'title' | 'author' | 'subject';
export type SortKey = 'relevance' | 'popular' | 'rating' | 'new' | 'old' | 'editions' | 'title' | 'random';
export type LengthKey = '' | 'short' | 'medium' | 'long';
export type AccessKey = '' | 'fulltext' | 'public';

export interface SearchParams {
  q: string;
  mode: SearchMode;
  genre: string;    // subject name, e.g. "science fiction"
  lang: string;     // MARC code, e.g. "eng"
  era: string;      // era id from ERAS
  length: LengthKey;
  access: AccessKey;
  sort: SortKey;
}

export const DEFAULT_SEARCH: SearchParams = {
  q: '', mode: 'all', genre: '', lang: '', era: '', length: '', access: '', sort: 'relevance',
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'popular', label: 'Popularity' },
  { value: 'rating', label: 'Top rated' },
  { value: 'new', label: 'Newest' },
  { value: 'old', label: 'Oldest' },
  { value: 'editions', label: 'Most editions' },
  { value: 'title', label: 'Title A–Z' },
  { value: 'random', label: 'Surprise me' },
];

const SORT_API: Record<SortKey, string | undefined> = {
  relevance: undefined, popular: 'readinglog', rating: 'rating', new: 'new',
  old: 'old', editions: 'editions', title: 'title', random: 'random',
};

export const ERAS: { id: string; label: string; from: number; to: number }[] = [
  { id: '2020s', label: '2020s', from: 2020, to: 2029 },
  { id: '2010s', label: '2010s', from: 2010, to: 2019 },
  { id: '2000s', label: '2000s', from: 2000, to: 2009 },
  { id: '1990s', label: '1990s', from: 1990, to: 1999 },
  { id: '1980s', label: '1980s', from: 1980, to: 1989 },
  { id: '1970s', label: '1970s', from: 1970, to: 1979 },
  { id: '1950-1969', label: '1950–1969', from: 1950, to: 1969 },
  { id: '1900-1949', label: '1900–1949', from: 1900, to: 1949 },
  { id: 'classic', label: 'Before 1900', from: -3000, to: 1899 },
];

export const LENGTHS: { id: Exclude<LengthKey, ''>; label: string; range: string }[] = [
  { id: 'short', label: 'Short (< 200 pages)', range: '[1 TO 199]' },
  { id: 'medium', label: 'Medium (200–400)', range: '[200 TO 400]' },
  { id: 'long', label: 'Long (400+ pages)', range: '[401 TO *]' },
];

export const ACCESS_OPTIONS: { id: Exclude<AccessKey, ''>; label: string }[] = [
  { id: 'fulltext', label: 'Readable online' },
  { id: 'public', label: 'Free & public domain' },
];

function quote(value: string): string {
  return `"${value.replace(/"/g, '')}"`;
}

/** Turns UI search state into an Open Library `q` (Solr syntax) and sort. */
export function buildQuery(p: SearchParams): { q: string; sort?: string } {
  const clauses: string[] = [];
  const text = p.q.trim();

  if (text) {
    if (p.mode === 'title') clauses.push(`title:${quote(text)}`);
    else if (p.mode === 'author') clauses.push(`author:${quote(text)}`);
    else if (p.mode === 'subject') clauses.push(`subject:${quote(text)}`);
    else clauses.push(text);
  }
  if (p.genre) clauses.push(`subject:${quote(p.genre)}`);
  if (p.lang) clauses.push(`language:${p.lang}`);

  const era = ERAS.find((e) => e.id === p.era);
  if (era) clauses.push(`first_publish_year:[${era.from} TO ${era.to}]`);

  const length = LENGTHS.find((l) => l.id === p.length);
  if (length) clauses.push(`number_of_pages_median:${length.range}`);

  if (p.access === 'fulltext') clauses.push('has_fulltext:true');
  if (p.access === 'public') clauses.push('ebook_access:public');

  // Browsing with no criteria: fall back to books people actually read.
  if (clauses.length === 0) clauses.push('readinglog_count:[50 TO *]');

  // Relevance only means something with search text.
  const sortKey: SortKey = p.sort === 'relevance' && !text ? 'popular' : p.sort;
  // A "top rated" list is noisy without a minimum number of readers.
  if (sortKey === 'rating' && !text) clauses.push('readinglog_count:[100 TO *]');

  return { q: clauses.join(' '), sort: SORT_API[sortKey] };
}

export interface SearchResult {
  books: Book[];
  total: number;
}

export async function searchBooks(
  p: SearchParams,
  offset = 0,
  limit = PAGE_SIZE,
  signal?: AbortSignal,
): Promise<SearchResult> {
  const { q, sort } = buildQuery(p);
  const params = new URLSearchParams({ q, offset: String(offset), limit: String(limit), fields: SEARCH_FIELDS });
  if (sort) params.set('sort', sort);
  const data = await getJson<{ docs?: SearchDoc[]; numFound?: number }>(`${BASE}/search.json?${params}`, signal);
  return { books: (data.docs ?? []).map(fromDoc), total: data.numFound ?? 0 };
}

export type TrendingPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'forever';

export async function getTrending(period: TrendingPeriod, limit = 12, signal?: AbortSignal): Promise<Book[]> {
  const data = await getJson<{ works?: SearchDoc[] }>(`${BASE}/trending/${period}.json?limit=${limit}`, signal);
  return (data.works ?? []).map(fromDoc);
}

// ---------------------------------------------------------------------------
// Works & authors

export interface WorkDetails {
  book: Book;
  description: string;
  firstSentence?: string;
  subjects: string[];
  people: string[];
  places: string[];
  times: string[];
  covers: number[];
  links: { title: string; url: string }[];
  ratings?: { average: number; count: number; counts: Record<string, number> };
  shelves?: { want_to_read: number; currently_reading: number; already_read: number };
}

interface WorkJson {
  title?: string;
  type?: { key: string };
  location?: string;        // set when this work was merged into another (type /type/redirect)
  description?: string | { value?: string };
  first_sentence?: string | { value?: string };
  subjects?: string[];
  subject_people?: string[];
  subject_places?: string[];
  subject_times?: string[];
  covers?: number[];
  links?: { title: string; url: string }[];
  authors?: { author: { key: string } }[];
  first_publish_date?: string;
}

function textValue(v: string | { value?: string } | undefined): string {
  return typeof v === 'string' ? v : v?.value ?? '';
}

/** Open Library descriptions are Markdown-ish and often end with a source footnote. */
export function cleanText(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .split(/\n-{3,}\n|\n\*{3,}\n/)[0]                // drop "----" appendix sections
    .replace(/^\s*\[\d+\]:\s*\S+.*$/gm, '')           // footnote link definitions
    .replace(/\(\s*\[[^\]]*\]\[\d+\]\.?\s*\)/g, '')   // "([Source][1].)"
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1')            // [text][1]
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '$1') // [text](url)
    .replace(/<[^>]+>/g, '')                          // stray HTML
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function getWork(id: string, signal?: AbortSignal, hops = 0): Promise<WorkDetails | null> {
  const searchParams = new URLSearchParams({ q: `key:/works/${id}`, fields: SEARCH_FIELDS, limit: '1' });
  const [search, work, ratings, shelves] = await Promise.all([
    getJson<{ docs?: SearchDoc[] }>(`${BASE}/search.json?${searchParams}`, signal),
    getJson<WorkJson>(`${BASE}/works/${id}.json`, signal).catch((err) => {
      if (isAbort(err)) throw err;
      return null;
    }),
    getJson<{ summary: { average: number | null; count: number }; counts: Record<string, number> }>(
      `${BASE}/works/${id}/ratings.json`, signal,
    ).catch(() => null),
    getJson<{ counts: WorkDetails['shelves'] }>(`${BASE}/works/${id}/bookshelves.json`, signal).catch(() => null),
  ]);

  // Merged duplicates leave a redirect stub behind; follow it to the surviving work.
  if (work?.type?.key === '/type/redirect' && work.location && hops < 3) {
    const target = work.location.replace('/works/', '');
    if (target && target !== id) return getWork(target, signal, hops + 1);
  }

  const doc = search.docs?.[0];
  if (!doc && !work?.title) return null;

  const book: Book = doc
    ? fromDoc(doc)
    : { id, title: work!.title!, authors: [], authorKeys: (work!.authors ?? []).map((a) => a.author.key.replace('/authors/', '')), coverId: work!.covers?.[0] };

  return {
    book,
    description: cleanText(textValue(work?.description)),
    firstSentence: cleanText(textValue(work?.first_sentence)) || undefined,
    subjects: cleanSubjects(work?.subjects ?? doc?.subject),
    people: (work?.subject_people ?? []).slice(0, 12),
    places: (work?.subject_places ?? []).slice(0, 12),
    times: (work?.subject_times ?? []).slice(0, 8),
    covers: (work?.covers ?? []).filter((c) => c > 0),
    links: work?.links ?? [],
    ratings: ratings && ratings.summary.average
      ? { average: ratings.summary.average, count: ratings.summary.count, counts: ratings.counts }
      : undefined,
    shelves: shelves?.counts,
  };
}

export interface AuthorDetails {
  key: string;
  name: string;
  bio: string;
  birthDate?: string;
  deathDate?: string;
  wikipedia?: string;
  hasPhoto: boolean;
  links: { title: string; url: string }[];
}

export async function getAuthor(key: string, signal?: AbortSignal): Promise<AuthorDetails | null> {
  const data = await getJson<{
    name?: string; personal_name?: string; bio?: string | { value?: string };
    birth_date?: string; death_date?: string; wikipedia?: string; photos?: number[];
    links?: { title: string; url: string }[];
  }>(`${BASE}/authors/${key}.json`, signal).catch((err) => {
    if (isAbort(err)) throw err;
    return null;
  });
  if (!data) return null;
  return {
    key,
    name: data.name ?? data.personal_name ?? 'Unknown author',
    bio: cleanText(textValue(data.bio)),
    birthDate: data.birth_date,
    deathDate: data.death_date,
    wikipedia: data.wikipedia,
    hasPhoto: Boolean(data.photos?.some((p) => p > 0)),
    links: data.links ?? [],
  };
}

export async function getAuthorWorks(key: string, limit = 24, signal?: AbortSignal): Promise<SearchResult> {
  const params = new URLSearchParams({
    q: `author_key:${key}`, sort: 'readinglog', limit: String(limit), fields: SEARCH_FIELDS,
  });
  const data = await getJson<{ docs?: SearchDoc[]; numFound?: number }>(`${BASE}/search.json?${params}`, signal);
  return { books: (data.docs ?? []).map(fromDoc), total: data.numFound ?? 0 };
}

export function openLibraryUrl(path: string): string {
  return `${BASE}${path}`;
}
