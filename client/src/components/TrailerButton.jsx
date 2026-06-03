import { useEffect, useState } from 'react';

import { discovery } from '../api/discovery.js';

export default function TrailerButton({ imdbId }) {
  const [trailer, setTrailer] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!imdbId) {
      setTrailer(null);
      return;
    }
    let alive = true;
    discovery
      .videos(imdbId)
      .then((d) => {
        if (alive) setTrailer(d?.enabled ? d.trailer : null);
      })
      .catch(() => alive && setTrailer(null));
    return () => {
      alive = false;
    };
  }, [imdbId]);

  if (!trailer?.key) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-gold-500 hover:text-gold-400"
      >
        <IconPlay className="h-4 w-4" />
        Watch trailer
      </button>

      {open && (
        <TrailerOverlay
          videoKey={trailer.key}
          name={trailer.name}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function TrailerOverlay({ videoKey, name, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (

    <div
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-black ring-1 ring-white/10 shadow-2xl"
      >
        <div className="aspect-video w-full">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube.com/embed/${videoKey}?autoplay=1&rel=0`}
            title={name || 'Trailer'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-2.5">
          <span className="min-w-0 truncate text-sm text-gray-300">{name || 'Trailer'}</span>
          <a
            href={`https://www.youtube.com/watch?v=${videoKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-xs text-gray-500 transition-colors hover:text-gold-400"
          >
            Open on YouTube ↗
          </a>
        </div>

        <button
          onClick={onClose}
          aria-label="Close trailer"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-gray-200 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-black/80"
        >
          <IconX className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function IconPlay({ className = 'h-4 w-4' }) {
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
      <path d="M7 4.5l12 7.5-12 7.5z" />
    </svg>
  );
}

function IconX({ className = 'h-4 w-4' }) {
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
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
