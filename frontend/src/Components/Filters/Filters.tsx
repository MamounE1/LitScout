import { useState, type FormEvent } from 'react';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ACCESS_OPTIONS, DEFAULT_SEARCH, ERAS, LENGTHS, SORT_OPTIONS,
  type SearchMode, type SearchParams,
} from '../../api/openLibrary';
import { GENRES, GENRE_GROUPS, LANGUAGES, languageName } from '../../api/catalog';
import { PHONE_QUERY, useMediaQuery } from '../../hooks';
import type { ViewMode } from '../BookCard/BookGrid';
import Modal from '../ui/Modal';
import './Filters.css';

interface FiltersProps {
  params: SearchParams;
  onChange: (changes: Partial<SearchParams>) => void;
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

const MODES: { value: SearchMode; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'title', label: 'Title' },
  { value: 'author', label: 'Author' },
  { value: 'subject', label: 'Subject' },
];

type FieldKey = 'mode' | 'genre' | 'era' | 'lang' | 'length' | 'access';

/** One labelled filter select. Shared by the desktop bar and the phone filter sheet. */
function FilterField({ field, params, onChange }: { field: FieldKey; params: SearchParams; onChange: FiltersProps['onChange'] }) {
  switch (field) {
    case 'mode':
      return (
        <label className="field">
          <span className="fieldLabel">Search in</span>
          <select className="select" value={params.mode} onChange={(e) => onChange({ mode: e.target.value as SearchMode })}>
            {MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
      );
    case 'genre': {
      // A genre that came from a subject tag link isn't in the catalog list; keep it selectable.
      const customGenre = params.genre && !GENRES.includes(params.genre) ? params.genre : '';
      return (
        <label className="field">
          <span className="fieldLabel">Genre</span>
          <select className="select" value={params.genre} onChange={(e) => onChange({ genre: e.target.value })}>
            <option value="">Any</option>
            {customGenre && <option value={customGenre}>{customGenre}</option>}
            {GENRE_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.genres.map((g) => <option key={g} value={g}>{g}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      );
    }
    case 'era':
      return (
        <label className="field">
          <span className="fieldLabel">Published</span>
          <select className="select" value={params.era} onChange={(e) => onChange({ era: e.target.value })}>
            <option value="">Any time</option>
            {ERAS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
        </label>
      );
    case 'lang':
      return (
        <label className="field">
          <span className="fieldLabel">Language</span>
          <select className="select" value={params.lang} onChange={(e) => onChange({ lang: e.target.value })}>
            <option value="">Any</option>
            {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </label>
      );
    case 'length':
      return (
        <label className="field">
          <span className="fieldLabel">Length</span>
          <select className="select" value={params.length} onChange={(e) => onChange({ length: e.target.value as SearchParams['length'] })}>
            <option value="">Any length</option>
            {LENGTHS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
      );
    case 'access':
      return (
        <label className="field">
          <span className="fieldLabel">Availability</span>
          <select className="select" value={params.access} onChange={(e) => onChange({ access: e.target.value as SearchParams['access'] })}>
            <option value="">Any</option>
            {ACCESS_OPTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </label>
      );
  }
}

const FILTER_FIELDS: FieldKey[] = ['genre', 'era', 'lang', 'length', 'access'];

export default function Filters({ params, onChange, view, onViewChange }: FiltersProps) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [text, setText] = useState(params.q);
  const [lastQ, setLastQ] = useState(params.q);
  const [showMore, setShowMore] = useState(Boolean(params.length || params.access));

  // Follow external changes to the query (e.g. header search) without an effect.
  if (params.q !== lastQ) {
    setLastQ(params.q);
    setText(params.q);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    onChange({ q: text.trim() });
  }

  const chips: { key: keyof SearchParams; label: string }[] = [];
  if (params.q) chips.push({ key: 'q', label: `“${params.q}”` });
  if (isPhone && params.mode !== 'all') chips.push({ key: 'mode', label: `In: ${MODES.find((m) => m.value === params.mode)?.label}` });
  if (params.genre) chips.push({ key: 'genre', label: params.genre });
  if (params.lang) chips.push({ key: 'lang', label: languageName(params.lang) });
  if (params.era) chips.push({ key: 'era', label: ERAS.find((e) => e.id === params.era)?.label ?? params.era });
  if (params.length) chips.push({ key: 'length', label: LENGTHS.find((l) => l.id === params.length)?.label ?? '' });
  if (params.access) chips.push({ key: 'access', label: ACCESS_OPTIONS.find((a) => a.id === params.access)?.label ?? '' });

  const activeCount = FILTER_FIELDS.filter((f) => params[f]).length + (params.mode !== 'all' ? 1 : 0);
  const resetFilters = () => onChange({ mode: 'all', genre: '', era: '', lang: '', length: '', access: '' });
  const sortOptions = params.q ? SORT_OPTIONS : SORT_OPTIONS.filter((o) => o.value !== 'relevance');
  const sortValue = !params.q && params.sort === 'relevance' ? 'popular' : params.sort;

  return (
    <div className="filters">
      <div className="filterBar">
        <form className="field filterSearch" onSubmit={submit} role="search">
          <label className={isPhone ? 'srOnly' : 'fieldLabel'} htmlFor="filterQ">Search</label>
          <div className="filterSearchBox">
            <Search size={16} className="filterSearchIcon" />
            <input
              id="filterQ"
              className="input"
              type="search"
              enterKeyHint="search"
              value={text}
              placeholder={params.mode === 'author' ? 'Author name' : 'Title, author, keyword…'}
              onChange={(e) => setText(e.target.value)}
            />
            {!isPhone && <select
              className="filterMode"
              value={params.mode}
              onChange={(e) => onChange({ mode: e.target.value as SearchMode })}
              aria-label="Search in"
            >
              {MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>}
          </div>
        </form>

        {isPhone ? (
          <button
            className={`btn btnSecondary filtersToggle ${activeCount ? 'hasActive' : ''}`}
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal size={18} />
            Filters
            {activeCount > 0 && <span className="filtersCount">{activeCount}</span>}
          </button>
        ) : (
          <>
            <FilterField field="genre" params={params} onChange={onChange} />
            <FilterField field="era" params={params} onChange={onChange} />
            <FilterField field="lang" params={params} onChange={onChange} />
            <div className="filterTools">
              <button
                className={`iconBtn ${showMore ? 'active' : ''}`}
                onClick={() => setShowMore((s) => !s)}
                aria-expanded={showMore}
                aria-label="More filters"
                title="More filters"
              >
                <SlidersHorizontal size={18} />
              </button>
            </div>
          </>
        )}
      </div>

      {!isPhone && showMore && (
        <div className="filterMore">
          <FilterField field="length" params={params} onChange={onChange} />
          <FilterField field="access" params={params} onChange={onChange} />
        </div>
      )}

      {isPhone && (
        <Modal
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title="Filters"
          footer={
            <>
              <button className="btn btnSecondary" onClick={resetFilters} disabled={activeCount === 0}>Reset</button>
              <button className="btn btnPrimary" onClick={() => setSheetOpen(false)}>Show results</button>
            </>
          }
        >
          <div className="filterSheet">
            {(['mode', ...FILTER_FIELDS] as FieldKey[]).map((f) => <FilterField key={f} field={f} params={params} onChange={onChange} />)}
          </div>
        </Modal>
      )}

      <div className="filterSummary">
        <div className="chipRow">
          {chips.map((c) => (
            <button key={c.key} className="chip filterChip" onClick={() => onChange({ [c.key]: DEFAULT_SEARCH[c.key] })}>
              {c.label} <X size={13} />
            </button>
          ))}
          {chips.length > 1 && (
            <button className="chip" onClick={() => onChange({ ...DEFAULT_SEARCH, mode: params.mode, sort: params.sort })}>
              Clear all
            </button>
          )}
        </div>
        <div className="filterSort">
          <label className="srOnly" htmlFor="filterSort">Sort by</label>
          <select
            id="filterSort"
            className="select selectInline"
            value={sortValue}
            onChange={(e) => onChange({ sort: e.target.value as SearchParams['sort'] })}
          >
            {sortOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="viewToggle" role="group" aria-label="View">
            <button className={`iconBtn ${view === 'grid' ? 'active' : ''}`} onClick={() => onViewChange('grid')} aria-pressed={view === 'grid'} aria-label="Grid view">
              <LayoutGrid size={18} />
            </button>
            <button className={`iconBtn ${view === 'list' ? 'active' : ''}`} onClick={() => onViewChange('list')} aria-pressed={view === 'list'} aria-label="List view">
              <List size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
