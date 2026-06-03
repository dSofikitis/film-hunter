import { useEffect, useState } from 'react';
import TitleCard from '../components/TitleCard.jsx';
import TitleModal from '../components/TitleModal.jsx';
import { discovery, posterForItem } from '../api/discovery.js';
import usePrefs, { PREF_KEYS } from '../hooks/usePrefs.js';

export default function ForYou() {
  const [state, setState] = useState({ status: 'loading' });
  const [selected, setSelected] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [hideWatchlist] = usePrefs(PREF_KEYS.hideWatchlistInDiscover, false);
  const [hideWatched] = usePrefs(PREF_KEYS.hideWatchedInDiscover, false);

  function load(fn) {
    return fn()
      .then((data) => setState({ status: 'ready', data }))
      .catch((e) => setState({ status: 'error', error: e.message }));
  }

  useEffect(() => {
    load(discovery.recommendations);
  }, []);

  async function refresh() {
    setRefreshing(true);
    await load(discovery.refreshRecommendations);
    setRefreshing(false);
  }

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

  if (state.status === 'loading') return <Message>Building your recommendations…</Message>;
  if (state.status === 'error') return <Message>Failed to load: {state.error}</Message>;

  const { enabled, results, seeds, lastSync } = state.data;

  const visible = (results || []).filter(
    (it) => !(hideWatchlist && it.in_watchlist === 1) && !(hideWatched && it.user_rating != null)
  );

  if (!enabled) {
    return (
      <Message>
        <p className="mb-2 text-gray-300">Recommendations need a TMDB API key</p>
        <p className="text-sm">
          Add <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">TMDB_API_KEY</code> to{' '}
          <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">.env</code> and restart the server.
        </p>
      </Message>
    );
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl tracking-wide text-white">For You</h1>
          <p className="mt-1 text-sm text-gray-500">
            Picks drawn from films you rated 8+
            {seeds ? ` · based on ${seeds} of your favorites` : ''}
            {lastSync ? ` · ${new Date(lastSync).toLocaleString()}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
        >
          <IconRefresh className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>

      {!results?.length ? (
        <Message>
          <p className="mb-2 text-gray-300">No recommendations yet.</p>
          <p className="text-sm">
            Rate a few films <span className="text-gold-400">8 or higher</span> and we'll find more like
            them. Make sure your library is enriched so titles are linked to TMDB.
          </p>
        </Message>
      ) : !visible.length ? (
        <Message>Every recommendation is already in your library — adjust filters in Settings.</Message>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {visible.map((it) => (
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

function IconRefresh({ className = 'h-4 w-4' }) {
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
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}
