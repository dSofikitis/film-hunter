import { useEffect, useRef, useState } from 'react';
import TitleCard from '../components/TitleCard.jsx';
import TitleModal from '../components/TitleModal.jsx';
import { discovery, posterForItem } from '../api/discovery.js';

export default function Search() {
  const [query, setQuery] = useState('');
  const [includeTv, setIncludeTv] = useState(false);
  const [state, setState] = useState({ status: 'idle' });
  const [selected, setSelected] = useState(null);
  const reqId = useRef(0);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setState({ status: 'idle' });
      return;
    }
    const id = ++reqId.current;
    setState({ status: 'loading' });
    const timer = setTimeout(() => {
      discovery
        .search(q, { includeTv })
        .then((data) => {
          if (id === reqId.current) setState({ status: 'ready', data });
        })
        .catch((e) => {
          if (id === reqId.current) setState({ status: 'error', error: e.message });
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [query, includeTv]);

  function handleChange(updated) {
    if (!updated) return;
    setState((prev) =>
      prev.status === 'ready'
        ? {
            ...prev,
            data: {
              ...prev.data,
              results: prev.data.results.map((it) =>
                it.tmdb_id === updated.tmdb_id ? { ...it, ...updated } : it
              ),
            },
          }
        : prev
    );
    setSelected((prev) => (prev && prev.tmdb_id === updated.tmdb_id ? { ...prev, ...updated } : prev));
  }

  const results = state.status === 'ready' ? state.data.results : [];
  const enabled = state.status !== 'ready' || state.data.enabled;

  return (
    <div>
      <h1 className="font-display text-4xl tracking-wide text-white">Search</h1>
      <p className="mt-1 text-sm text-gray-500">
        Find any film on TMDB and add it to your library
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
            <IconSearch className="h-4 w-4" />
          </span>
          <input
            type="text"
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for a movie…"
            className="w-full rounded-xl border border-ink-700 bg-ink-850 py-2.5 pl-9 pr-3 text-sm text-gray-100 placeholder-gray-500 outline-none transition-colors focus:border-gold-500"
          />
        </div>
        <label className="flex shrink-0 cursor-pointer select-none items-center gap-2 text-sm text-gray-400">
          <input
            type="checkbox"
            checked={includeTv}
            onChange={(e) => setIncludeTv(e.target.checked)}
            className="h-4 w-4 accent-gold-500"
          />
          Include TV
        </label>
      </div>

      <div className="mt-6">
        {state.status === 'idle' && (
          <Message>Type a title to search TMDB.</Message>
        )}
        {state.status === 'loading' && <Message>Searching…</Message>}
        {state.status === 'error' && <Message>Search failed: {state.error}</Message>}
        {state.status === 'ready' && !enabled && (
          <Message>
            <p className="mb-2 text-gray-300">Search needs a TMDB API key.</p>
            <p className="text-sm">
              Add <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">TMDB_API_KEY</code> to{' '}
              <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">.env</code> and restart.
            </p>
          </Message>
        )}
        {state.status === 'ready' && enabled && !results.length && (
          <Message>No matches for "{state.data.query || query.trim()}".</Message>
        )}
        {state.status === 'ready' && enabled && results.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {results.map((it) => (
              <TitleCard
                key={it.tmdb_id}
                item={it}
                posterUrl={posterForItem(it)}
                onChange={handleChange}
                onOpen={setSelected}
              />
            ))}
          </div>
        )}
      </div>

      {selected && (
        <TitleModal
          item={selected}
          posterUrl={posterForItem(selected)}
          onClose={() => setSelected(null)}
          onChange={handleChange}
        />
      )}
    </div>
  );
}

function Message({ children }) {
  return <div className="py-20 text-center text-gray-500">{children}</div>;
}

function IconSearch({ className = 'h-4 w-4' }) {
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
