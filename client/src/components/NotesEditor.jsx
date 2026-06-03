import { useCallback, useEffect, useRef, useState } from 'react';
import { libraryApi } from '../api/library.js';

function IconHeart({ className = 'h-4 w-4', filled = false }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20.5l-1.4-1.3C5.7 14.8 3 12.2 3 8.9 3 6.4 5 4.5 7.5 4.5c1.5 0 2.9.7 3.8 1.9.9-1.2 2.3-1.9 3.8-1.9C18.6 4.5 21 6.4 21 8.9c0 3.3-2.7 5.9-7.6 10.3L12 20.5z" />
    </svg>
  );
}

const SAVE_DELAY = 700;

export default function NotesEditor({ imdbId }) {
  const [notes, setNotes] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saveState, setSaveState] = useState('idle');
  const timer = useRef(null);

  useEffect(() => {
    let alive = true;
    setLoaded(false);
    if (!imdbId) return undefined;
    libraryApi
      .getMeta(imdbId)
      .then((m) => {
        if (!alive) return;
        setNotes(m.notes || '');
        setFavorite(!!m.favorite);
        setLoaded(true);
      })
      .catch(() => alive && setLoaded(true));
    return () => {
      alive = false;
      clearTimeout(timer.current);
    };
  }, [imdbId]);

  const saveNotes = useCallback(
    (value) => {
      if (!imdbId) return;
      setSaveState('saving');
      libraryApi
        .setMeta(imdbId, { notes: value })
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('idle'));
    },
    [imdbId]
  );

  function onNotesChange(e) {
    const value = e.target.value;
    setNotes(value);
    setSaveState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveNotes(value), SAVE_DELAY);
  }

  function toggleFavorite() {
    if (!imdbId) return;
    const next = !favorite;
    setFavorite(next);
    libraryApi.setMeta(imdbId, { favorite: next }).catch(() => setFavorite(!next));
  }

  if (!imdbId) {
    return (
      <p className="text-xs text-gray-500">
        Add this title to your library (rate it or add to watchlist) to keep notes.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Notes</h3>
        <button
          type="button"
          onClick={toggleFavorite}
          title={favorite ? 'Remove from favorites' : 'Mark as favorite'}
          className={[
            'flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs transition-colors',
            favorite
              ? 'border-red-500/50 bg-red-500/10 text-red-400'
              : 'border-ink-700 bg-ink-800 text-gray-400 hover:text-gray-200',
          ].join(' ')}
        >
          <IconHeart className="h-3.5 w-3.5" filled={favorite} />
          {favorite ? 'Favorite' : 'Favorite'}
        </button>
      </div>

      <textarea
        value={notes}
        onChange={onNotesChange}
        disabled={!loaded}
        rows={3}
        placeholder="Your private notes about this title…"
        className="w-full resize-y rounded-lg border border-ink-700 bg-ink-850 px-3 py-2 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500/30"
      />

      <div className="h-3 text-[11px] text-gray-500">
        {saveState === 'saving' && 'Saving…'}
        {saveState === 'saved' && 'Saved'}
      </div>
    </div>
  );
}
