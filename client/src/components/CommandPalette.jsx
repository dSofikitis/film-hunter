import { useCallback, useEffect, useRef, useState } from 'react';
import { libraryApi, posterFor } from '../api/library.js';
import TitleModal from './TitleModal.jsx';
import { typeLabel } from '../lib.js';

function IconSearch({ className = 'h-5 w-5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.3-4.3" />
    </svg>
  );
}

const DEBOUNCE_MS = 180;

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const reqId = useRef(0);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setResults([]);
    setActive(0);
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    const myId = ++reqId.current;
    const t = setTimeout(() => {
      libraryApi
        .search(q, 12)
        .then((data) => {
          if (myId !== reqId.current) return;
          setResults(data.results || []);
          setActive(0);
          setLoading(false);
        })
        .catch(() => {
          if (myId !== reqId.current) return;
          setResults([]);
          setLoading(false);
        });
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, results]);

  async function openResult(row) {
    if (!row) return;

    try {
      const res = await fetch(`/api/titles/${encodeURIComponent(row.imdb_id)}`);
      setSelected(res.ok ? await res.json() : row);
    } catch {
      setSelected(row);
    }
    setOpen(false);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (!results.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      openResult(results[active]);
    }
  }

  return (
    <>
      {open && (
        <div
          onClick={close}
          className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-ink-900 ring-1 ring-ink-700 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center gap-3 border-b border-ink-700/70 px-4 py-3">
              <span className="text-gray-500">
                <IconSearch />
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search your library…"
                className="flex-1 bg-transparent text-base text-gray-100 placeholder-gray-500 outline-none"
              />
              <kbd className="hidden rounded border border-ink-700 bg-ink-800 px-1.5 py-0.5 text-[10px] text-gray-500 sm:inline">
                Esc
              </kbd>
            </div>

            <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-1">
              {query.trim() && !loading && results.length === 0 && (
                <div className="px-4 py-8 text-center text-sm text-gray-500">No matches.</div>
              )}
              {!query.trim() && (
                <div className="px-4 py-8 text-center text-sm text-gray-500">
                  Type to search titles, directors, genres…
                </div>
              )}

              {results.map((row, idx) => (
                <button
                  key={row.imdb_id}
                  data-idx={idx}
                  type="button"
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => openResult(row)}
                  className={[
                    'flex w-full items-center gap-3 px-3 py-2 text-left transition-colors',
                    idx === active ? 'bg-ink-800' : 'hover:bg-ink-850',
                  ].join(' ')}
                >
                  <Poster row={row} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-gray-100">{row.title}</span>
                      {row.user_rating != null && (
                        <span className="shrink-0 text-xs font-semibold text-gold-400">
                          ★ {row.user_rating}
                        </span>
                      )}
                      {row.in_watchlist === 1 && row.user_rating == null && (
                        <span className="shrink-0 rounded bg-gold-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-gold-400">
                          Watchlist
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-gray-500">
                      {[row.year, typeLabel(row.type)].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {selected && (
        <TitleModal
          item={selected}
          posterUrl={selected.imdb_id ? posterFor(selected.imdb_id) : null}
          onClose={() => setSelected(null)}
          onChange={(updated) =>
            updated && setSelected((prev) => (prev ? { ...prev, ...updated } : prev))
          }
        />
      )}
    </>
  );
}

function Poster({ row }) {
  const [ok, setOk] = useState(true);
  const url = row.imdb_id ? posterFor(row.imdb_id) : null;
  return (
    <div className="h-12 w-8 shrink-0 overflow-hidden rounded bg-ink-800 ring-1 ring-ink-700">
      {url && ok ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setOk(false)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-sm">🎬</div>
      )}
    </div>
  );
}
