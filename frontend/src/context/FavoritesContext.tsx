import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import type { Book } from '../utils/openLibrary';

interface FavoriteRow {
  id: number;
  book_id: string;
  title: string;
  authors: string[] | null;
  cover_url: string | null;
  created_at: string;
}

interface FavoritesContextValue {
  favorites: Book[];
  isFavorite: (bookId: string) => boolean;
  toggleFavorite: (book: Book) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function toBook(row: FavoriteRow): Book {
  return {
    id: row.book_id,
    volumeInfo: {
      title: row.title,
      authors: row.authors ?? undefined,
      imageLinks: row.cover_url ? { thumbnail: row.cover_url } : undefined,
    },
  };
}

function toPayload(book: Book) {
  return {
    book_id: book.id,
    title: book.volumeInfo.title,
    authors: book.volumeInfo.authors ?? null,
    cover_url: book.volumeInfo.imageLinks?.thumbnail ?? null,
  };
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  const [favorites, setFavorites] = useState<Book[]>([]);

  useEffect(() => {
    if (!user || !token) {
      setFavorites([]);
      return;
    }

    (async () => {
      const res = await fetch(`${API_URL}/favorites`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const rows: FavoriteRow[] = await res.json();
        setFavorites(rows.map(toBook));
      }
    })();
  }, [user, token]);

  function isFavorite(bookId: string): boolean {
    return favorites.some((book) => book.id === bookId);
  }

  async function toggleFavorite(book: Book) {
    if (!user || !token) return;

    const already = isFavorite(book.id);
    if (already) {
      setFavorites((prev) => prev.filter((b) => b.id !== book.id));
      await fetch(`${API_URL}/favorites/${book.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    } else {
      setFavorites((prev) => [...prev, book]);
      await fetch(`${API_URL}/favorites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(toPayload(book)),
      });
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
