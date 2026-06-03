import { useEffect, useRef, useState } from 'react';
import { adminApi } from '../../api/admin.js';

function IconWrench(p) {
  return (
    <svg className={p.className || 'h-4 w-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.5 5.5a4 4 0 0 0-5.2 5.2L4 16l4 4 5.3-5.3a4 4 0 0 0 5.2-5.2l-2.5 2.5-2.8-.7-.7-2.8z" />
    </svg>
  );
}

function pct(s) {
  if (!s || !s.total) return 0;
  return Math.min(100, Math.round((s.processed / s.total) * 100));
}

export default function RepairPanel() {
  const [status, setStatus] = useState(null);
  const [note, setNote] = useState(null);
  const timer = useRef(null);

  const load = () => adminApi.enrichStatus().then(setStatus).catch(() => {});

  useEffect(() => {
    load();
    return () => clearInterval(timer.current);
  }, []);

  useEffect(() => {
    clearInterval(timer.current);
    if (status?.running) {
      timer.current = setInterval(load, 1000);
    }
    return () => clearInterval(timer.current);
  }, [status?.running]);

  async function repair() {
    setNote(null);
    try {
      const res = await adminApi.runEnrich();
      if (res.started === false) {
        const reason =
          res.reason === 'no-tmdb-key'
            ? 'A TMDB API key is required to enrich titles.'
            : 'Enrichment is already running.';
        setNote({ ok: false, message: reason });
      }
      if (res.status) setStatus(res.status);
      else await load();
    } catch (e) {
      setNote({ ok: false, message: e.message });
    }
  }

  const pending = status?.pending;
  const running = status?.running;
  const noKey = status && status.tmdb === false;
  const progress = pct(status);

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Repair library</h2>
        <button
          type="button"
          onClick={repair}
          disabled={running || noKey}
          className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
        >
          <IconWrench className="h-4 w-4" />
          {running ? 'Repairing…' : 'Repair library'}
        </button>
      </div>

      <p className="mb-3 text-xs text-gray-500">
        Backfills missing TMDB ids, posters, overviews, and directors. Safe to re-run — it only
        touches titles that still need data.
      </p>

      {noKey && (
        <div className="mb-3 rounded-xl border border-orange-500/40 bg-orange-500/10 px-4 py-3 text-sm text-orange-300">
          No TMDB API key configured. Add{' '}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-gold-400">TMDB_API_KEY</code> to{' '}
          <code className="rounded bg-ink-800 px-1 py-0.5 text-gold-400">.env</code> and restart.
        </div>
      )}

      {note && (
        <div className="mb-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          ✕ {note.message}
        </div>
      )}

      {pending && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="No TMDB id" value={pending.tmdb_id} />
          <Stat label="No poster" value={pending.poster_path} />
          <Stat label="No overview" value={pending.overview} />
          <Stat label="No directors" value={pending.directors} />
        </div>
      )}

      {(running || (status && status.finishedAt)) && (
        <div className="mt-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5">
          <div className="mb-2 flex items-center justify-between text-xs text-gray-400">
            <span>{running ? 'Enriching from TMDB…' : 'Last run complete'}</span>
            <span className="tabular-nums">
              {status.processed}/{status.total || '?'} · {status.matched} matched
              {status.failed ? ` · ${status.failed} failed` : ''}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-ink-800 ring-1 ring-ink-700">
            <div
              className="h-full rounded-full bg-gold-500 transition-[width] duration-500"
              style={{ width: `${running ? Math.max(progress, 3) : 100}%` }}
            />
          </div>
          {status.message && (
            <p className="mt-2 truncate text-xs text-gray-500" title={status.message}>
              {status.message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-ink-700/60 bg-ink-850 px-3 py-2.5">
      <div className={`text-lg font-semibold ${value ? 'text-orange-400' : 'text-emerald-400'}`}>
        {(value ?? 0).toLocaleString()}
      </div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}
