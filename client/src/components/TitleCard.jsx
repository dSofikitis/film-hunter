import { useEffect, useState } from 'react';
import { typeLabel, formatRuntime, ratingColor } from '../lib.js';
import CardActions from './CardActions.jsx';

export default function TitleCard({ item, posterUrl, onChange, onOpen }) {
  const [imgOk, setImgOk] = useState(true);
  const showImg = posterUrl && imgOk;

  useEffect(() => setImgOk(true), [posterUrl]);

  const publicRating = item.tmdb_rating ?? item.imdb_rating;

  const openProps = onOpen
    ? {
        role: 'button',
        tabIndex: 0,
        onClick: () => onOpen(item),
        onKeyDown: (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(item);
          }
        },
      }
    : {};

  return (
    <div
      {...openProps}
      className={`group relative overflow-hidden rounded-lg bg-ink-850 ring-1 ring-ink-700/60 transition duration-200 hover:ring-gold-500/60 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/40 ${
        onOpen ? 'cursor-pointer' : ''
      }`}
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-ink-800">
        {showImg ? (
          <img
            src={posterUrl}
            alt={item.title}
            loading="lazy"
            onError={() => setImgOk(false)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-ink-800 to-ink-900 p-3 text-center">
            <span className="text-3xl">🎬</span>
            <span className="line-clamp-3 text-sm font-medium text-gray-300">{item.title}</span>
          </div>
        )}

        {item.user_rating != null && (
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-black/75 px-2 py-1 text-sm font-bold text-gold-400 backdrop-blur">
            ★ {item.user_rating}
          </div>
        )}

        {item.in_watchlist === 1 && item.user_rating == null && (
          <div className="absolute left-2 top-2 rounded-md bg-gold-500/90 px-2 py-0.5 text-xs font-semibold text-ink-950 backdrop-blur">
            Watchlist
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/95 via-black/80 to-transparent p-3 transition-transform duration-200 group-hover:translate-y-0">
          {item.overview && (
            <p className="line-clamp-4 text-xs leading-snug text-gray-300">{item.overview}</p>
          )}
          {item.directors && (
            <p className="mt-1 text-[11px] text-gray-400">Dir. {item.directors}</p>
          )}
        </div>
      </div>

      <div className="space-y-1 p-2.5">
        <h3 className="line-clamp-1 text-sm font-semibold text-gray-100" title={item.title}>
          {item.title}
        </h3>
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{item.year || '—'}</span>
          <span className="rounded bg-ink-700 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-gray-300">
            {typeLabel(item.type)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          {publicRating != null ? (
            <span className={ratingColor(publicRating)}>
              {item.tmdb_rating != null ? 'TMDB' : 'IMDb'} {Number(publicRating).toFixed(1)}
            </span>
          ) : (
            <span className="text-gray-600">—</span>
          )}
          {formatRuntime(item.runtime) && (
            <span className="text-gray-500">{formatRuntime(item.runtime)}</span>
          )}
        </div>

        {onChange && <CardActions item={item} onChange={onChange} />}
      </div>
    </div>
  );
}
