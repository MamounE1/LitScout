import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, Home, Library, ListOrdered, Moon, Search, Sun, User } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLibrary } from '../../store/library';
import './Header.css';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/browse', label: 'Browse', icon: Compass, end: false },
  { to: '/library', label: 'Library', icon: Library, end: false },
  { to: '/lists', label: 'Lists', icon: ListOrdered, end: false },
  { to: '/profile', label: 'Profile', icon: User, end: false },
];

/**
 * On phones the header slides away while scrolling down and returns on any scroll up,
 * giving the content more of the screen (the bottom tab bar always stays).
 */
function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    function update() {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      if (Math.abs(delta) < 6) return;
      const typing = document.activeElement?.closest('.headerSearch');
      setHidden(delta > 0 && y > 120 && !typing);
      lastY = y;
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  return hidden;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export default function Header() {
  const { isDark, toggleTheme } = useTheme();
  const profileName = useLibrary((s) => s.profile.name);
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hidden = useHideOnScroll();

  // Mirror the current browse query in the header field.
  useEffect(() => {
    setQuery(location.pathname === '/browse' ? params.get('q') ?? '' : '');
  }, [location.pathname, params]);

  // "/" focuses search from anywhere (except while typing).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && !target.isContentEditable) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    const next = new URLSearchParams(location.pathname === '/browse' ? params : undefined);
    if (q) next.set('q', q);
    else next.delete('q');
    navigate(`/browse?${next.toString()}`);
    inputRef.current?.blur();
  }

  return (
    <>
      <header className={`siteHeader ${hidden ? 'headerHidden' : ''}`}>
        <div className="headerInner">
          <Link to="/" className="headerLogo" aria-label="LitScout home">
            <img src="/favicon.svg" alt="" width={30} height={30} />
            <span className="headerWordmark">LitScout</span>
          </Link>

          <nav className="headerNav" aria-label="Main">
            {NAV_ITEMS.slice(0, 4).map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `navLink ${isActive ? 'active' : ''}`}>
                {label}
              </NavLink>
            ))}
          </nav>

          <form className="headerSearch" role="search" onSubmit={handleSearch}>
            <Search size={16} className="headerSearchIcon" />
            <input
              ref={inputRef}
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search books, authors…"
              aria-label="Search books"
            />
            <kbd className="headerKbd" aria-hidden="true">/</kbd>
          </form>

          <div className="headerActions">
            <button className="iconBtn" onClick={toggleTheme} aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
              {isDark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <NavLink to="/profile" className="headerAvatar" aria-label="Your profile" title={profileName}>
              {getInitials(profileName)}
            </NavLink>
            {/* Accounts are disabled while the app runs local-only (see README).
                To re-enable, wrap in <Link to="/login"> and drop `disabled`. */}
            <button className="btn btnPrimary btnSm signInBtn" disabled title="Accounts are coming soon. Your data is saved on this device.">
              Sign In
            </button>
          </div>
        </div>
      </header>

      <nav className="mobileNav" aria-label="Main">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobileNavLink ${isActive ? 'active' : ''}`}>
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
