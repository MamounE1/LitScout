import { Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { BookActionsProvider } from './context/BookActionsContext';
import Layout from './Components/Layout/Layout';
import HomePage from './Pages/HomePage';
import BrowsePage from './Pages/BrowsePage';
import TrendingPage from './Pages/TrendingPage';
import BookDetailsPage from './Pages/BookDetailsPage';
import AuthorPage from './Pages/AuthorPage';
import LibraryPage from './Pages/LibraryPage';
import ListsPage from './Pages/ListsPage';
import ListDetailsPage from './Pages/ListDetailsPage';
import ProfilePage from './Pages/ProfilePage';
import NotFoundPage from './Pages/NotFoundPage';

// The app runs local-only for now: the library lives in localStorage (src/store/library.ts).
// Accounts (src/context/AuthContext.tsx, src/lib/firebase.ts, Login/Register pages) are kept
// but not mounted. To bring them back, wrap the tree in <AuthProvider> and add the
// /login and /register routes inside the layout.

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BookActionsProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="browse" element={<BrowsePage />} />
              <Route path="search" element={<Navigate to="/browse" replace />} />
              <Route path="trending" element={<TrendingPage />} />
              <Route path="book/:id" element={<BookDetailsPage />} />
              <Route path="author/:id" element={<AuthorPage />} />
              <Route path="library" element={<LibraryPage />} />
              <Route path="favorites" element={<Navigate to="/library?status=favorites" replace />} />
              <Route path="lists" element={<ListsPage />} />
              <Route path="lists/:id" element={<ListDetailsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BookActionsProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
