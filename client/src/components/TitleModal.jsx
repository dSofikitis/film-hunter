import { useEffect, useRef, useState } from 'react';
import { typeLabel, formatRuntime, ratingColor } from '../lib.js';
import CardActions from './CardActions.jsx';
import TrailerButton from './TrailerButton.jsx';
import ProvidersRow from './ProvidersRow.jsx';
import NotesEditor from './NotesEditor.jsx';
import TagEditor from './TagEditor.jsx';
import { IconX } from './icons.jsx';

export default function TitleModal({ item, posterUrl, onClose, onChange }) {
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [show, setShow] = useState(false);

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const id = requestAnimationFrame(() => setShow(true));
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, []);

  const itemKey = item?.imdb_id ?? item?.tmdb_id;
  useEffect(() => {
    setImgLoaded(false);
    setImgError(false);
  }, [itemKey]);

  if (!item) return null;

  const showPoster = posterUrl && !imgError;
  const publicRating = item.tmdb_rating ?? item.imdb_rating;
  const genres = (item.genre || '').split(',').map((s) => s.trim()).filter(Boolean);

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md transition-opacity duration-300 sm:p-6 ${
        show ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-3xl overflow-hidden rounded-[32px] ring-1 ring-white/10 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.85)] transition-all duration-300 ${
          show ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <div className="absolute inset-0">
          {showPoster && (
            <img
              src={posterUrl}
              alt=""
              aria-hidden
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              className={`h-full w-full scale-125 object-cover blur-2xl transition-opacity duration-700 ${
                imgLoaded ? 'opacity-40' : 'opacity-0'
              }`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/95 to-ink-900/80" />
        </div>

        <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:p-8">
          <div className="mx-auto w-40 shrink-0 sm:mx-0 sm:w-48">
            <div className="aspect-[2/3] overflow-hidden rounded-3xl bg-ink-800 ring-1 ring-white/10 shadow-xl shadow-black/40">
              {showPoster ? (
                <img
                  src={posterUrl}
                  alt={item.title}
                  onLoad={() => setImgLoaded(true)}
                  onError={() => setImgError(true)}
                  className={`h-full w-full object-cover transition-opacity duration-500 ${
                    imgLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-5xl">🎬</div>
              )}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-display text-4xl leading-none tracking-wide text-white sm:text-5xl">
              {item.title}
            </h2>
            {item.original_title && item.original_title !== item.title && (
              <p className="mt-1 text-sm italic text-gray-400">{item.original_title}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gray-300">
              {item.year && <span>{item.year}</span>}
              <Dot />
              <span>{typeLabel(item.type)}</span>
              {formatRuntime(item.runtime) && (
                <>
                  <Dot />
                  <span>{formatRuntime(item.runtime)}</span>
                </>
              )}
            </div>

            {genres.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {genres.map((g) => (
                  <span
                    key={g}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-gray-200 ring-1 ring-white/5"
                  >
                    {g}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              {item.user_rating != null && (
                <span className="font-semibold text-gold-400">
                  ★ {item.user_rating} <span className="font-normal text-gray-500">your rating</span>
                </span>
              )}
              {publicRating != null && (
                <span className={ratingColor(publicRating)}>
                  {item.tmdb_rating != null ? 'TMDB' : 'IMDb'} {Number(publicRating).toFixed(1)}
                </span>
              )}
            </div>

            {item.overview && (
              <p className="mt-4 max-h-44 overflow-y-auto pr-1 text-sm leading-relaxed text-gray-300">
                {item.overview}
              </p>
            )}
            {item.directors && (
              <p className="mt-3 text-sm text-gray-400">
                Directed by <span className="text-gray-200">{item.directors}</span>
              </p>
            )}

            {onChange && (
              <div className="mt-6 max-w-[16rem]">
                <CardActions item={item} onChange={onChange} compact={false} />
              </div>
            )}

            {item.imdb_id && (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <TrailerButton imdbId={item.imdb_id} />
                </div>
                <ProvidersRow imdbId={item.imdb_id} />
                <NotesEditor imdbId={item.imdb_id} />
                <TagEditor imdbId={item.imdb_id} />
              </>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-gray-200 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-black/70"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Dot() {
  return <span className="text-gray-600">·</span>;
}
