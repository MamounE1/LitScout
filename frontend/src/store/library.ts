// Local-first library: reading statuses, scores, progress, favorites, custom lists
// and an activity log, persisted to localStorage (one key, versioned) and synced
// across open tabs. No account or backend needed.

import { useSyncExternalStore } from 'react';
import type { Book } from '../api/openLibrary';

export type ReadingStatus = 'reading' | 'planning' | 'completed' | 'paused' | 'dropped';

export const STATUSES: { id: ReadingStatus; label: string; verb: string; color: string }[] = [
  { id: 'reading', label: 'Reading', verb: 'Started reading', color: 'var(--status-reading)' },
  { id: 'planning', label: 'Plan to Read', verb: 'Plans to read', color: 'var(--status-planning)' },
  { id: 'completed', label: 'Completed', verb: 'Finished', color: 'var(--status-completed)' },
  { id: 'paused', label: 'Paused', verb: 'Paused', color: 'var(--status-paused)' },
  { id: 'dropped', label: 'Dropped', verb: 'Dropped', color: 'var(--status-dropped)' },
];

export function statusInfo(status: ReadingStatus) {
  return STATUSES.find((s) => s.id === status)!;
}

export interface LibraryEntry {
  bookId: string;
  status: ReadingStatus;
  score: number;          // 0 = unscored, otherwise 1–10
  progress: number;       // pages read
  totalPages: number;     // 0 = unknown
  startedAt: string;      // YYYY-MM-DD or ''
  finishedAt: string;     // YYYY-MM-DD or ''
  rereads: number;
  notes: string;
  addedAt: number;
  updatedAt: number;
}

export interface CustomList {
  id: string;
  name: string;
  description: string;
  bookIds: string[];
  createdAt: number;
  updatedAt: number;
}

export type ActivityKind = 'status' | 'score' | 'favorite' | 'list-add' | 'list-create';

export interface Activity {
  id: string;
  kind: ActivityKind;
  bookId?: string;
  listId?: string;
  text: string;
  at: number;
}

export interface Profile {
  name: string;
  yearlyGoal: number;
}

export interface LibraryState {
  version: 1;
  books: Record<string, Book>;          // snapshots for every referenced book
  entries: Record<string, LibraryEntry>;
  favorites: string[];                  // ordered, most recent first
  lists: CustomList[];
  activity: Activity[];                 // most recent first, capped
  profile: Profile;
}

const STORAGE_KEY = 'litscout:library';
const ACTIVITY_LIMIT = 150;

function emptyState(): LibraryState {
  return {
    version: 1, books: {}, entries: {}, favorites: [], lists: [], activity: [],
    profile: { name: 'Reader', yearlyGoal: 12 },
  };
}

function isValidState(value: unknown): value is LibraryState {
  const v = value as LibraryState | null;
  return Boolean(v && v.version === 1 && v.books && v.entries && Array.isArray(v.favorites) && Array.isArray(v.lists));
}

const STATUS_IDS = new Set<string>(['reading', 'planning', 'completed', 'paused', 'dropped']);
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/**
 * Fill in anything missing from saved or imported data (older versions, hand-edited backups),
 * so one malformed record can never crash a page.
 */
function normalize(raw: LibraryState): LibraryState {
  const base = emptyState();
  const books: Record<string, Book> = {};
  for (const [id, b] of Object.entries(raw.books ?? {})) {
    if (!b || typeof b !== 'object') continue;
    books[id] = { ...b, id, title: str(b.title) || 'Untitled', authors: strs(b.authors), authorKeys: strs(b.authorKeys) };
  }
  const entries: Record<string, LibraryEntry> = {};
  for (const [id, e] of Object.entries(raw.entries ?? {})) {
    if (!e || typeof e !== 'object' || !books[id]) continue;
    entries[id] = {
      bookId: id,
      status: STATUS_IDS.has(e.status) ? e.status : 'planning',
      score: Math.min(10, Math.max(0, num(e.score))),
      progress: num(e.progress),
      totalPages: num(e.totalPages),
      startedAt: str(e.startedAt),
      finishedAt: str(e.finishedAt),
      rereads: num(e.rereads),
      notes: str(e.notes),
      addedAt: num(e.addedAt, Date.now()),
      updatedAt: num(e.updatedAt, Date.now()),
    };
  }
  const lists: CustomList[] = (Array.isArray(raw.lists) ? raw.lists : [])
    .filter((l) => l && typeof l.id === 'string')
    .map((l) => ({
      id: l.id,
      name: str(l.name) || 'Untitled list',
      description: str(l.description),
      bookIds: strs(l.bookIds).filter((id) => books[id]),
      createdAt: num(l.createdAt, Date.now()),
      updatedAt: num(l.updatedAt, Date.now()),
    }));
  const activity: Activity[] = (Array.isArray(raw.activity) ? raw.activity : [])
    .filter((a) => a && typeof a.text === 'string' && typeof a.at === 'number');
  return {
    version: 1,
    books,
    entries,
    favorites: strs(raw.favorites).filter((id) => books[id]),
    lists,
    activity,
    profile: {
      name: str(raw.profile?.name) || base.profile.name,
      yearlyGoal: num(raw.profile?.yearlyGoal, base.profile.yearlyGoal),
    },
  };
}

function load(): LibraryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidState(parsed)) return normalize(parsed);
    }
  } catch (err) {
    console.error('Could not read saved library, starting fresh:', err);
  }
  return emptyState();
}

let state: LibraryState = load();
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function commit(next: LibraryState) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.error('Could not save library:', err);
  }
  emit();
}

// Keep tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      emit();
    }
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getLibrary(): LibraryState {
  return state;
}

/** Subscribe to a slice of the library. The selector must return a stable reference for unchanged data. */
export function useLibrary<T>(selector: (s: LibraryState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

// ---------------------------------------------------------------------------
// Helpers

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function withActivity(s: LibraryState, a: Omit<Activity, 'id' | 'at'>): Activity[] {
  return [{ ...a, id: uid(), at: Date.now() }, ...s.activity].slice(0, ACTIVITY_LIMIT);
}

function withBook(s: LibraryState, book: Book): Record<string, Book> {
  // Keep the richer snapshot if we already have one.
  const prev = s.books[book.id];
  return { ...s.books, [book.id]: { ...prev, ...book, coverId: book.coverId ?? prev?.coverId } };
}

/** Drop book snapshots nothing refers to any more. */
function pruneBooks(s: LibraryState): LibraryState {
  const used = new Set<string>([...Object.keys(s.entries), ...s.favorites, ...s.lists.flatMap((l) => l.bookIds)]);
  const books: Record<string, Book> = {};
  for (const id of used) if (s.books[id]) books[id] = s.books[id];
  return { ...s, books };
}

// ---------------------------------------------------------------------------
// Entries

export function newEntry(book: Book, status: ReadingStatus = 'planning'): LibraryEntry {
  const now = Date.now();
  return {
    bookId: book.id, status, score: 0, progress: 0, totalPages: book.pages ?? 0,
    startedAt: status === 'reading' ? today() : '',
    finishedAt: '', rereads: 0, notes: '', addedAt: now, updatedAt: now,
  };
}

/** Insert or update a library entry, logging meaningful changes to the activity feed. */
export function saveEntry(book: Book, changes: Partial<LibraryEntry>) {
  const prev = state.entries[book.id];
  const base = prev ?? newEntry(book, changes.status ?? 'planning');
  const next: LibraryEntry = { ...base, ...changes, bookId: book.id, updatedAt: Date.now() };

  // Smart defaults as the status moves along.
  if (next.status === 'reading' && !next.startedAt) next.startedAt = today();
  if (next.status === 'completed') {
    if (!next.finishedAt) next.finishedAt = today();
    if (next.totalPages && (!prev || prev.status !== 'completed')) next.progress = next.totalPages;
  }
  if (next.totalPages) next.progress = Math.min(next.progress, next.totalPages);

  let activity = state.activity;
  if (!prev || prev.status !== next.status) {
    activity = withActivity({ ...state, activity }, {
      kind: 'status', bookId: book.id, text: statusInfo(next.status).verb,
    });
  }
  if (next.score && next.score !== prev?.score) {
    activity = withActivity({ ...state, activity }, {
      kind: 'score', bookId: book.id, text: `Rated ${next.score}/10`,
    });
  }

  commit({ ...state, books: withBook(state, book), entries: { ...state.entries, [book.id]: next }, activity });
}

export function setStatus(book: Book, status: ReadingStatus) {
  saveEntry(book, { status });
}

export function removeEntry(bookId: string) {
  if (!state.entries[bookId]) return;
  const entries = { ...state.entries };
  delete entries[bookId];
  commit(pruneBooks({ ...state, entries }));
}

export function restoreEntry(book: Book, entry: LibraryEntry) {
  commit({ ...state, books: withBook(state, book), entries: { ...state.entries, [book.id]: entry } });
}

// ---------------------------------------------------------------------------
// Favorites

export function isFavorite(bookId: string): boolean {
  return state.favorites.includes(bookId);
}

/** Returns true if the book is now a favorite. */
export function toggleFavorite(book: Book): boolean {
  if (state.favorites.includes(book.id)) {
    commit(pruneBooks({ ...state, favorites: state.favorites.filter((id) => id !== book.id) }));
    return false;
  }
  commit({
    ...state,
    books: withBook(state, book),
    favorites: [book.id, ...state.favorites],
    activity: withActivity(state, { kind: 'favorite', bookId: book.id, text: 'Added to favorites' }),
  });
  return true;
}

// ---------------------------------------------------------------------------
// Custom lists

export function createList(name: string, description = '', firstBook?: Book): CustomList {
  const now = Date.now();
  const list: CustomList = {
    id: uid(), name: name.trim() || 'Untitled list', description: description.trim(),
    bookIds: firstBook ? [firstBook.id] : [], createdAt: now, updatedAt: now,
  };
  commit({
    ...state,
    books: firstBook ? withBook(state, firstBook) : state.books,
    lists: [list, ...state.lists],
    activity: withActivity(state, { kind: 'list-create', listId: list.id, text: `Created the list “${list.name}”` }),
  });
  return list;
}

export function updateList(id: string, changes: Partial<Pick<CustomList, 'name' | 'description' | 'bookIds'>>) {
  commit(pruneBooks({
    ...state,
    lists: state.lists.map((l) => (l.id === id ? { ...l, ...changes, updatedAt: Date.now() } : l)),
  }));
}

export function deleteList(id: string) {
  commit(pruneBooks({ ...state, lists: state.lists.filter((l) => l.id !== id) }));
}

export function restoreList(list: CustomList, books: Book[]) {
  let books_ = state.books;
  for (const b of books) books_ = { ...books_, [b.id]: b };
  commit({ ...state, books: books_, lists: [list, ...state.lists.filter((l) => l.id !== list.id)] });
}

export function toggleInList(listId: string, book: Book): boolean {
  const list = state.lists.find((l) => l.id === listId);
  if (!list) return false;
  const has = list.bookIds.includes(book.id);
  const bookIds = has ? list.bookIds.filter((id) => id !== book.id) : [...list.bookIds, book.id];
  const lists = state.lists.map((l) => (l.id === listId ? { ...l, bookIds, updatedAt: Date.now() } : l));
  const next: LibraryState = {
    ...state,
    books: has ? state.books : withBook(state, book),
    lists,
    activity: has ? state.activity : withActivity(state, {
      kind: 'list-add', bookId: book.id, listId, text: `Added to “${list.name}”`,
    }),
  };
  commit(has ? pruneBooks(next) : next);
  return !has;
}

export function moveInList(listId: string, bookId: string, delta: number) {
  const list = state.lists.find((l) => l.id === listId);
  if (!list) return;
  const ids = [...list.bookIds];
  const from = ids.indexOf(bookId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  updateList(listId, { bookIds: ids });
}

// ---------------------------------------------------------------------------
// Profile & data management

export function updateProfile(changes: Partial<Profile>) {
  commit({ ...state, profile: { ...state.profile, ...changes } });
}

export function exportLibrary(): string {
  return JSON.stringify({ app: 'LitScout', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

/** Replaces the library with an exported file. Throws on invalid input. */
export function importLibrary(json: string) {
  const parsed = JSON.parse(json);
  if (!isValidState(parsed)) throw new Error('This file is not a LitScout library export.');
  commit(normalize(parsed));
}

export function clearLibrary() {
  commit(emptyState());
}
