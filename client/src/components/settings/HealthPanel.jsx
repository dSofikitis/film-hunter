import { useState } from 'react';
import { adminApi } from '../../api/admin.js';

function IconStethoscope(p) {
  return (
    <svg className={p.className || 'h-4 w-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 3v5a4 4 0 0 0 8 0V3" />
      <path d="M8.5 16a5 5 0 0 0 10 0v-2" />
      <circle cx="18.5" cy="11" r="2.5" />
    </svg>
  );
}

function Row({ label, count, tone = 'warn', children, fixLabel, onFix, busy }) {
  const clean = !count;
  const toneClass = clean
    ? 'text-emerald-400'
    : tone === 'bad'
      ? 'text-red-400'
      : 'text-orange-400';
  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-850 p-3.5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-100">{label}</p>
          {children && <p className="mt-0.5 text-xs text-gray-500">{children}</p>}
        </div>
        <span className={`shrink-0 text-lg font-semibold tabular-nums ${toneClass}`}>
          {clean ? '✓' : count.toLocaleString()}
        </span>
        {fixLabel && !clean && (
          <button
            type="button"
            onClick={onFix}
            disabled={busy}
            className="shrink-0 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
          >
            {busy ? 'Fixing…' : fixLabel}
          </button>
        )}
      </div>
    </div>
  );
}

export default function HealthPanel() {
  const [report, setReport] = useState(null);
  const [running, setRunning] = useState(false);
  const [busyFix, setBusyFix] = useState(null);
  const [note, setNote] = useState(null);

  async function run() {
    setRunning(true);
    setNote(null);
    try {
      setReport(await adminApi.health());
    } catch (e) {
      setNote({ ok: false, message: e.message });
    } finally {
      setRunning(false);
    }
  }

  async function fix(action, label) {
    setBusyFix(action);
    setNote(null);
    try {
      const { result } = await adminApi.fix(action);
      const n = result.removed ?? result.deleted ?? 0;
      setNote({ ok: true, message: `${label}: ${n} affected.` });
      await run();
    } catch (e) {
      setNote({ ok: false, message: e.message });
    } finally {
      setBusyFix(null);
    }
  }

  const g = report?.enrichmentGaps;

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Library health</h2>
        <button
          type="button"
          onClick={run}
          disabled={running}
          className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
        >
          <IconStethoscope className="h-4 w-4" />
          {running ? 'Scanning…' : report ? 'Re-scan' : 'Run check'}
        </button>
      </div>

      {note && (
        <div
          className={`mb-3 rounded-xl border px-4 py-3 text-sm ${
            note.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300'
          }`}
        >
          {note.ok ? '✓ ' : '✕ '}
          {note.message}
        </div>
      )}

      {!report && !running && (
        <p className="rounded-xl border border-ink-700 bg-ink-850 px-4 py-3 text-sm text-gray-500">
          Run a check to scan for enrichment gaps, duplicates, orphan rows, and stray artwork.
        </p>
      )}

      {report && (
        <div className="space-y-2">
          <Row label="Rated and on watchlist" tone="bad" count={report.ratedAndWatchlisted.count}
            fixLabel="Remove from watchlist" busy={busyFix === 'removeRatedFromWatchlist'}
            onFix={() => fix('removeRatedFromWatchlist', 'Removed rated titles from watchlist')}>
            Titles you've rated should not also sit on the watchlist.
          </Row>

          <Row label="Orphan rating rows" tone="bad" count={report.orphanRows.ratings.count}>
            Ratings pointing at a title that no longer exists.
          </Row>
          <Row label="Orphan watchlist rows" tone="bad" count={report.orphanRows.watchlist.count}>
            Watchlist entries pointing at a missing title.
          </Row>

          <Row label="Out-of-range user ratings" tone="bad" count={report.badRatings.count}>
            Ratings outside the valid 1–10 range.
          </Row>

          <Row label="Duplicate title + year" count={report.duplicates.byTitleYear.count}>
            Different IMDb ids sharing the same title and year.
          </Row>
          <Row label="Shared TMDB id" tone="bad" count={report.duplicates.byTmdb.count}>
            Two IMDb ids linked to one TMDB film (the unique index should prevent this).
          </Row>

          <Row label="Orphan artwork files" count={report.orphanArtwork.count}
            fixLabel="Delete artwork" busy={busyFix === 'deleteOrphanArtwork'}
            onFix={() => fix('deleteOrphanArtwork', 'Deleted orphan artwork')}>
            Cached posters with no matching title ({report.orphanArtwork.scanned} files scanned). Re-fetchable from TMDB.
          </Row>

          {g && (
            <div className="rounded-2xl border border-ink-700 bg-ink-850 p-3.5">
              <p className="text-sm font-semibold text-gray-100">Enrichment gaps</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Gap label="No TMDB id" value={g.tmdb_id.count} />
                <Gap label="No poster" value={g.poster_path.count} />
                <Gap label="No overview" value={g.overview.count} />
                <Gap label="No directors" value={g.directors.count} />
              </div>
              <p className="mt-2 text-xs text-gray-500">Use the Repair panel below to backfill these from TMDB.</p>
            </div>
          )}

          <p className="pt-1 text-right text-xs text-gray-600">
            Scanned {new Date(report.generatedAt).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}

function Gap({ label, value }) {
  return (
    <div className="rounded-xl border border-ink-700/60 bg-ink-800 px-3 py-2">
      <div className={`text-lg font-semibold ${value ? 'text-orange-400' : 'text-emerald-400'}`}>
        {value.toLocaleString()}
      </div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}
