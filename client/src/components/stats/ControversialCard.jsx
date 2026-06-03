import { useState } from 'react';
import { posterFor, posterForTmdb } from '../../api.js';
import { ratingColor } from '../../lib.js';

export default function ControversialCard({ item, onOpen }) {
  const [imgOk, setImgOk] = useState(true);
  const url = item.imdb_id?.startsWith('tt')
    ? posterFor(item.imdb_id)
    : item.tmdb_id
      ? posterForTmdb(item.tmdb_id)
      : item.imdb_id
        ? posterFor(item.imdb_id)
        : null;
  const showImg = url && imgOk;

  const positive = (item.delta || 0) > 0;
  const deltaText = `${positive ? '+' : ''}${item.delta}`;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen?.(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen?.(item);
        }
      }}
      className="group flex cursor-pointer items-center gap-3 rounded-xl border border-ink-700/60 bg-ink-850 p-2.5 transition-colors hover:border-gold-500/60"
    >
      <div className="h-[72px] w-12 shrink-0 overflow-hidden rounded-md bg-ink-800">
        {showImg ? (
          <img
            src={url}
            alt={item.title}
            loading="lazy"
            onError={() => setImgOk(false)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-lg">🎬</div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 text-sm font-semibold text-gray-100" title={item.title}>
          {item.title}
        </p>
        <p className="text-xs text-gray-500">{item.year || '—'}</p>
        <div className="mt-1 flex items-center gap-2 text-xs">
          <span className="font-semibold text-gold-400">★ {item.user_rating}</span>
          <span className="text-gray-600">vs</span>
          <span className={ratingColor(item.imdb_rating)}>
            IMDb {Number(item.imdb_rating).toFixed(1)}
          </span>
        </div>
      </div>

      <div
        className={`shrink-0 rounded-md px-2 py-1 text-sm font-bold tabular-nums ${
          positive
            ? 'bg-emerald-500/15 text-emerald-400'
            : 'bg-red-500/15 text-red-400'
        }`}
        title={positive ? 'You rated above the crowd' : 'You rated below the crowd'}
      >
        {deltaText}
      </div>
    </div>
  );
}
