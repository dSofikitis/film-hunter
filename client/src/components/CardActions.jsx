import { useState } from 'react';
import { api, refOf } from '../api.js';
import { IconPlus, IconX } from './icons.jsx';

export default function CardActions({ item, onChange, compact = true }) {
  const [busy, setBusy] = useState(false);
  const rated = item.user_rating != null;
  const inWatchlist = item.in_watchlist === 1;

  async function run(fn) {
    if (busy) return;
    setBusy(true);
    try {
      onChange(await fn());
    } catch (err) {
      console.error('Action failed:', err);
    } finally {
      setBusy(false);
    }
  }

  function onRateChange(e) {
    const v = e.target.value;
    if (v === '') return;
    if (v === 'clear') return run(() => api.clearRating(item.imdb_id));
    return run(() => api.setRating(refOf(item), Number(v)));
  }

  function toggleWatch() {
    return run(() =>
      inWatchlist ? api.removeWatchlist(item.imdb_id) : api.addWatchlist(refOf(item))
    );
  }

  const watchBtn = [
    'flex items-center justify-center gap-1.5 rounded-md border border-ink-700 bg-ink-800 px-2 py-1 text-gray-400 transition-colors disabled:opacity-50',
    inWatchlist ? 'hover:text-red-400' : 'hover:text-gray-200',
  ].join(' ');

  return (

    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <select
        value={rated ? String(item.user_rating) : ''}
        onChange={onRateChange}
        disabled={busy}
        title={rated ? 'Your rating (watched)' : 'Rate — marks as watched'}
        className={[
          'flex-1 cursor-pointer rounded-md border px-1.5 py-1 text-xs outline-none',
          'border-ink-700 bg-ink-800 focus:border-gold-500',
          rated ? 'font-semibold text-gold-400' : 'text-gray-400',
        ].join(' ')}
      >
        <option value="" disabled hidden>
          ☆ Rate
        </option>
        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={String(n)}>
            ★ {n}
          </option>
        ))}
        {rated && <option value="clear">✕ Clear</option>}
      </select>

      <button
        type="button"
        onClick={toggleWatch}
        disabled={busy}
        title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
        className={watchBtn}
      >
        {inWatchlist ? <IconX className="h-4 w-4" /> : <IconPlus className="h-4 w-4" />}
        {!compact && (
          <span className="hidden text-xs lg:inline">{inWatchlist ? 'Remove' : 'Watchlist'}</span>
        )}
      </button>
    </div>
  );
}
