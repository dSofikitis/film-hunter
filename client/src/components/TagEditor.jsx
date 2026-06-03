import { useEffect, useRef, useState } from 'react';
import { libraryApi } from '../api/library.js';

function IconTag({ className = 'h-3.5 w-3.5' }) {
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
      <path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9z" />
      <circle cx="7.5" cy="7.5" r="1.25" />
    </svg>
  );
}

function IconClose({ className = 'h-3 w-3' }) {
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

export default function TagEditor({ imdbId }) {
  const [tags, setTags] = useState([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    setTags([]);
    if (!imdbId) return undefined;
    libraryApi
      .getMeta(imdbId)
      .then((m) => alive.current && setTags(m.tags || []))
      .catch(() => {});
    return () => {
      alive.current = false;
    };
  }, [imdbId]);

  async function addTag() {
    const tag = draft.trim();
    if (!tag || busy || !imdbId) return;
    setBusy(true);
    try {
      const res = await libraryApi.addTag(imdbId, tag);
      if (alive.current) {
        setTags(res.tags || []);
        setDraft('');
      }
    } catch {

    } finally {
      if (alive.current) setBusy(false);
    }
  }

  async function removeTag(tag) {
    if (busy || !imdbId) return;
    setBusy(true);
    try {
      const res = await libraryApi.removeTag(imdbId, tag);
      if (alive.current) setTags(res.tags || []);
    } catch {

    } finally {
      if (alive.current) setBusy(false);
    }
  }

  function onKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag();
    }
  }

  if (!imdbId) {
    return (
      <p className="text-xs text-gray-500">
        Add this title to your library to tag it.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-500">
        <IconTag /> Tags
      </h3>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="group/tag flex items-center gap-1 rounded-full bg-ink-700 px-2.5 py-0.5 text-xs text-gray-200 ring-1 ring-ink-600"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                disabled={busy}
                title={`Remove “${tag}”`}
                className="text-gray-500 transition-colors hover:text-red-400 disabled:opacity-50"
              >
                <IconClose />
              </button>
            </span>
          ))}
        </div>
      )}

      <input
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={busy}
        placeholder="Add a tag, then Enter…"
        className="w-full rounded-md border border-ink-700 bg-ink-850 px-3 py-1.5 text-sm text-gray-100 placeholder-gray-600 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500/30"
      />
    </div>
  );
}
