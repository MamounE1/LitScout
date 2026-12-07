import { useEffect } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import Header from '../Header/Header';
import ErrorBoundary from './ErrorBoundary';
import './Layout.css';

export default function Layout() {
  const { pathname } = useLocation();
  const navType = useNavigationType();

  // New pages start at the top; back/forward keeps the browser's restored position.
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navType]);

  return (
    <div className="appShell">
      <a href="#main" className="skipLink">Skip to content</a>
      <Header />
      <main id="main" className="appMain">
        {/* Keyed by path so moving to another page clears a previous crash. */}
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="appFooter">
        <div className="footerInner">
          <span>
            Book data from <a href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>.
            Your library is stored on this device.
          </span>
          <span className="muted">LitScout · Discover your next read</span>
        </div>
      </footer>
    </div>
  );
}
