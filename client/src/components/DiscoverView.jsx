import { useEffect, useState } from 'react';
import TitleCard from './TitleCard.jsx';
import TitleModal from './TitleModal.jsx';
import { posterForTmdb } from '../api.js';
import usePrefs, { PREF_KEYS } from '../hooks/usePrefs.js';

export default function DiscoverView({ load, emptyLabel }) {
  const [state, setState] = useState({ status: 'loading' });
  const [selected, setSelected] = useState(null);
  const [hideWatchlist] = usePrefs(PREF_KEYS.hideWatchlistInDiscover, false);
  const [hideWatched] = usePrefs(PREF_KEYS.hideWatchedInDiscover, false);

  useEffect(() => {
    let alive = true;
    let timer;
    let attempts = 0;
    const fetchOnce = () => {
      load()
        .then((data) => {
          if (!alive) return;
          setState({ status: 'ready', data });

          const syncing = data.enabled && !data.lastSync && !(data.results || []).length;
          if (syncing && attempts++ < 5) timer = setTimeout(fetchOnce, 1500);
        })
        .catch((e) => alive && setState({ status: 'error', error: e.message }));
    };
    fetchOnce();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [load]);

  if (state.status === 'loading') return <Message>Loading…</Message>;
  if (state.status === 'error') return <Message>Failed to load: {state.error}</Message>;

  const { enabled, results, lastSync } = state.data;

  if (!enabled) {
    return (
      <Message>
        <p className="mb-2 text-gray-300">Discovery needs a TMDB API key.</p>
        <p className="text-sm">
          Add <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">TMDB_API_KEY</code> to{' '}
          <code className="rounded bg-ink-800 px-1.5 py-0.5 text-gold-400">.env</code> and restart the server.
        </p>
      </Message>
    );
  }

  if (enabled && !lastSync && !results?.length) return <Message>Loading discovery…</Message>;
  if (!results?.length) return <Message>{emptyLabel}</Message>;

  const visible = results.filter(
    (it) => !(hideWatchlist && it.in_watchlist === 1) && !(hideWatched && it.user_rating != null)
  );

  function handleChange(updated) {
    if (!updated) return;
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        results: prev.data.results.map((it) =>
          it.tmdb_id === updated.tmdb_id ? { ...it, ...updated } : it
        ),
      },
    }));
    setSelected((prev) => (prev && prev.tmdb_id === updated.tmdb_id ? { ...prev, ...updated } : prev));
  }

  return (
    <div>
      {lastSync && (
        <p className="mb-4 text-xs text-gray-500">
          Synced from TMDB · {new Date(lastSync).toLocaleString()}
        </p>
      )}
      {visible.length === 0 ? (
        <Message>Everything here is already in your library — adjust filters in Settings.</Message>
      ) : (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {visible.map((it) => (
          <TitleCard
            key={it.tmdb_id}
            item={it}
            posterUrl={posterForTmdb(it.tmdb_id)}
            onChange={handleChange}
            onOpen={setSelected}
          />
        ))}
      </div>
      )}

      {selected && (
        <TitleModal
          item={selected}
          posterUrl={posterForTmdb(selected.tmdb_id)}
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
