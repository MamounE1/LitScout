import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useAuth } from './AuthContext';
import { db } from '../lib/firebase';
import type { Book } from '../utils/openLibrary';

// Firestore layout: users/{uid}/favorites/{bookId}
interface FavoriteDoc {
  book_id: string;
  title: string;
  authors: string[] | null;
  cover_url: string | null;
}

interface FavoritesContextValue {
  favorites: Book[];
  isFavorite: (bookId: string) => boolean;
  toggleFavorite: (book: Book) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

function toBook(row: FavoriteDoc): Book {
  return {
    id: row.book_id,
    volumeInfo: {
      title: row.title,
      authors: row.authors ?? undefined,
      imageLinks: row.cover_url ? { thumbnail: row.cover_url } : undefined,
    },
  };
}

function toPayload(book: Book): FavoriteDoc {
  return {
    book_id: book.id,
    title: book.volumeInfo.title,
    authors: book.volumeInfo.authors ?? null,
    cover_url: book.volumeInfo.imageLinks?.thumbnail ?? null,
  };
}

// Open Library ids look like "/works/OL123W"; slashes aren't allowed in doc ids.
function docId(bookId: string): string {
  return bookId.replace(/\//g, '_');
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<Book[]>([]);
  const uid = user?.id;

  useEffect(() => {
    if (!uid || !db) {
      setFavorites([]);
      return;
    }

    const q = query(collection(db, 'users', uid, 'favorites'), orderBy('created_at'));
    return onSnapshot(
      q,
      (snap) => setFavorites(snap.docs.map((d) => toBook(d.data() as FavoriteDoc))),
      (err) => console.error('Failed to load favorites:', err),
    );
  }, [uid]);

  function isFavorite(bookId: string): boolean {
    return favorites.some((book) => book.id === bookId);
  }

  async function toggleFavorite(book: Book) {
    if (!uid || !db) return;

    const ref = doc(db, 'users', uid, 'favorites', docId(book.id));
    try {
      if (isFavorite(book.id)) {
        setFavorites((prev) => prev.filter((b) => b.id !== book.id));
        await deleteDoc(ref);
      } else {
        setFavorites((prev) => [...prev, book]);
        await setDoc(ref, { ...toPayload(book), created_at: serverTimestamp() });
      }
    } catch (err) {
      console.error('Failed to update favorite:', err);
    }
  }

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavorites(): FavoritesContextValue {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }
  return context;
}
