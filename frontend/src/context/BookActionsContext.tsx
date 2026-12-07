import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Book } from '../api/openLibrary';
import {
  getLibrary, removeEntry, restoreEntry, saveEntry, statusInfo,
  toggleFavorite as toggleFavoriteInStore, type ReadingStatus,
} from '../store/library';
import { useToast } from './ToastContext';
import EntryEditor from '../Components/EntryEditor/EntryEditor';
import ListPicker from '../Components/ListPicker/ListPicker';

interface BookActions {
  /** Opens the full library editor (status, score, progress, dates, notes). */
  openEditor: (book: Book) => void;
  /** Opens the "add to custom lists" picker. */
  openListPicker: (book: Book) => void;
  setStatus: (book: Book, status: ReadingStatus) => void;
  removeFromLibrary: (book: Book) => void;
  toggleFavorite: (book: Book) => void;
}

const BookActionsContext = createContext<BookActions | null>(null);

export function BookActionsProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [editing, setEditing] = useState<Book | null>(null);
  const [picking, setPicking] = useState<Book | null>(null);

  const removeFromLibrary = useCallback((book: Book) => {
    const entry = getLibrary().entries[book.id];
    const snapshot = getLibrary().books[book.id] ?? book;
    if (!entry) return;
    removeEntry(book.id);
    toast(`Removed “${book.title}” from your library`, {
      label: 'Undo',
      onClick: () => restoreEntry(snapshot, entry),
    });
  }, [toast]);

  const setStatus = useCallback((book: Book, status: ReadingStatus) => {
    saveEntry(book, { status });
    toast(`${statusInfo(status).label}: ${book.title}`);
  }, [toast]);

  const toggleFavorite = useCallback((book: Book) => {
    const added = toggleFavoriteInStore(book);
    toast(added ? 'Added to favorites' : 'Removed from favorites', {
      label: 'Undo',
      onClick: () => toggleFavoriteInStore(book),
    });
  }, [toast]);

  const value = useMemo<BookActions>(() => ({
    openEditor: setEditing,
    openListPicker: setPicking,
    setStatus,
    removeFromLibrary,
    toggleFavorite,
  }), [setStatus, removeFromLibrary, toggleFavorite]);

  return (
    <BookActionsContext.Provider value={value}>
      {children}
      {editing && (
        <EntryEditor
          book={editing}
          onClose={() => setEditing(null)}
          onSaved={(status) => toast(`Saved to ${statusInfo(status).label}`)}
          onRemove={() => {
            removeFromLibrary(editing);
            setEditing(null);
          }}
        />
      )}
      {picking && <ListPicker book={picking} onClose={() => setPicking(null)} />}
    </BookActionsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBookActions(): BookActions {
  const ctx = useContext(BookActionsContext);
  if (!ctx) throw new Error('useBookActions must be used within BookActionsProvider');
  return ctx;
}
