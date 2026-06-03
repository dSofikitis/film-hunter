import { useEffect, useState } from 'react';
import DropZone from '../components/DropZone.jsx';
import { api } from '../api.js';
import { IconStar, IconBookmark, IconSheet, IconDownload } from '../components/icons.jsx';
import ExportFormatsPanel from '../components/settings/ExportFormatsPanel.jsx';
import RepairPanel from '../components/settings/RepairPanel.jsx';
import HealthPanel from '../components/settings/HealthPanel.jsx';
import BackupsPanel from '../components/settings/BackupsPanel.jsx';
import usePrefs, { PREF_KEYS } from '../hooks/usePrefs.js';

function summarize(kind, data) {
  if (kind === 'catalog') {
    return `Imported ${data.titles} titles, ${data.ratings} ratings, ${data.watchlist} watchlist entries.`;
  }
  if (data.kind === 'watchlist') return `Imported ${data.watchlist} watchlist entries.`;
  if (data.kind === 'ratings') return `Imported ${data.ratings} ratings.`;
  return `Imported ${data.titles} titles.`;
}

export default function Settings() {
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);

  const [hideWatchlist, setHideWatchlist] = usePrefs(PREF_KEYS.hideWatchlistInDiscover, false);
  const [hideWatched, setHideWatched] = usePrefs(PREF_KEYS.hideWatchedInDiscover, false);
  const [hideForYou, setHideForYou] = usePrefs(PREF_KEYS.hideForYou, false);
  const [hideStats, setHideStats] = usePrefs(PREF_KEYS.hideStats, false);

  const refresh = () => api.status().then(setStatus).catch(() => {});
  useEffect(() => {
    refresh();
  }, []);

  async function run(kind, fn, file) {
    setBusy(kind);
    setResult(null);
    try {
      const data = await fn(file);
      setResult({ kind, ok: true, message: summarize(kind, data) });
      await refresh();
    } catch (err) {
      setResult({ kind, ok: false, message: err.message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-4xl tracking-wide text-white">Settings</h1>
      <p className="mt-1 text-sm text-gray-500">Import, export, and manage your library</p>

      {status && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Titles" value={status.titles} />
          <Stat label="Ratings" value={status.ratings} />
          <Stat label="Watchlist" value={status.watchlist} />
          <Stat label="Enriched" value={status.enriched} />
        </div>
      )}

      <Section title="Display">
        <Toggle
          label="Hide watchlisted titles from New Releases & Upcoming"
          hint="Don't show discovery titles already on your watchlist"
          value={hideWatchlist}
          onChange={setHideWatchlist}
        />
        <Toggle
          label="Hide already-watched titles from New Releases & Upcoming"
          hint="Don't show discovery titles you've already rated"
          value={hideWatched}
          onChange={setHideWatched}
        />
        <Toggle
          label="Hide the For You tab"
          hint="Remove personalized recommendations from the nav"
          value={hideForYou}
          onChange={setHideForYou}
        />
        <Toggle
          label="Hide the Stats tab"
          hint="Remove the insights dashboard from the nav"
          value={hideStats}
          onChange={setHideStats}
        />
      </Section>

      <Section title="Import">
        <DropZone
          title="Import ratings"
          hint="Drop an IMDb ratings CSV, or choose a file"
          accept=".csv,text/csv"
          icon={<IconStar className="h-5 w-5" />}
          busy={busy === 'ratings'}
          onFile={(f) => run('ratings', api.importRatings, f)}
        />
        <DropZone
          title="Import watchlist"
          hint="Drop an IMDb watchlist CSV, or choose a file"
          accept=".csv,text/csv"
          icon={<IconBookmark className="h-5 w-5" />}
          busy={busy === 'watchlist'}
          onFile={(f) => run('watchlist', api.importWatchlist, f)}
        />
        <DropZone
          title="Import full catalog"
          hint="Drop a multi-sheet .xlsx (Titles / Ratings / Watchlist)"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          icon={<IconSheet className="h-5 w-5" />}
          busy={busy === 'catalog'}
          onFile={(f) => run('catalog', api.importCatalog, f)}
        />
      </Section>

      {result && (
        <div
          className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
            result.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300'
          }`}
        >
          {result.ok ? '✓ ' : '✕ '}
          {result.message}
        </div>
      )}

      <Section title="Export">
        <div className="flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-gold-400 ring-1 ring-ink-700">
            <IconSheet className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-100">Export full catalog</p>
            <p className="truncate text-xs text-gray-500">
              Download everything as a multi-sheet .xlsx workbook
            </p>
          </div>
          <a
            href={api.exportCatalogUrl}
            className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400"
          >
            <IconDownload className="h-4 w-4" />
            <span className="hidden lg:inline">Download</span>
          </a>
        </div>
        <div className="mt-3">
          <ExportFormatsPanel />
        </div>
      </Section>

      <RepairPanel />
      <HealthPanel />
      <BackupsPanel />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mt-8">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Toggle({ label, hint, value, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      role="switch"
      aria-checked={value}
      className="flex w-full items-center gap-3 rounded-xl border border-ink-700 bg-ink-850 px-3.5 py-3 text-left transition-colors hover:border-ink-600"
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-gray-100">{label}</p>
        {hint && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
          value ? 'bg-gold-500' : 'bg-ink-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            value ? 'left-[18px]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-ink-700/60 bg-ink-850 px-3 py-2.5">
      <div className="text-lg font-semibold text-gray-100">{value?.toLocaleString?.() ?? value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}
