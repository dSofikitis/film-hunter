import { useEffect, useState } from 'react';
import { adminApi } from '../../api/admin.js';
import { IconDownload } from '../icons.jsx';

function IconDatabase(p) {
  return (
    <svg className={p.className || 'h-4 w-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5" />
      <path d="M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
    </svg>
  );
}
function IconRestore(p) {
  return (
    <svg className={p.className || 'h-4 w-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 4v4h4" />
    </svg>
  );
}

function formatSize(bytes) {
  if (bytes == null) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export default function BackupsPanel() {
  const [backups, setBackups] = useState(null);
  const [busy, setBusy] = useState(null);
  const [note, setNote] = useState(null);

  const refresh = () =>
    adminApi
      .listBackups()
      .then((d) => setBackups(d.backups || []))
      .catch((e) => setNote({ ok: false, message: e.message }));

  useEffect(() => {
    refresh();
  }, []);

  async function backUpNow() {
    setBusy('create');
    setNote(null);
    try {
      const { backup } = await adminApi.createBackup();
      setNote({ ok: true, message: `Created snapshot ${backup.name}.` });
      await refresh();
    } catch (e) {
      setNote({ ok: false, message: e.message });
    } finally {
      setBusy(null);
    }
  }

  async function restore(name) {
    if (!window.confirm(
      `Restore from "${name}"?\n\nThis replaces your current database. A safety snapshot of the current data is taken first, and the server must be restarted for the restore to take effect.`
    )) return;
    setBusy(name);
    setNote(null);
    try {
      await adminApi.restoreBackup(name);
      setNote({
        ok: true,
        message: `Restored "${name}". Restart the server to load it (a pre-restore safety snapshot was saved).`,
      });
      await refresh();
    } catch (e) {
      setNote({ ok: false, message: e.message });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">Backups</h2>
        <button
          type="button"
          onClick={backUpNow}
          disabled={busy === 'create'}
          className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400 disabled:opacity-50"
        >
          <IconDatabase className="h-4 w-4" />
          {busy === 'create' ? 'Backing up…' : 'Back up now'}
        </button>
      </div>

      <p className="mb-3 text-xs text-gray-500">
        Snapshots of <code className="rounded bg-ink-800 px-1 py-0.5 text-gold-400">movies.db</code> only —
        cached posters are reproducible from TMDB and aren't included.
      </p>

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

      <div className="space-y-2">
        {backups == null && <p className="text-sm text-gray-500">Loading…</p>}
        {backups != null && backups.length === 0 && (
          <p className="rounded-xl border border-ink-700 bg-ink-850 px-4 py-3 text-sm text-gray-500">
            No backups yet. Create one to be safe before importing or repairing.
          </p>
        )}
        {(backups || []).map((b) => (
          <div
            key={b.name}
            className="flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-gold-400 ring-1 ring-ink-700">
              <IconDatabase className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-100" title={b.name}>{b.name}</p>
              <p className="truncate text-xs text-gray-500">
                {new Date(b.mtime).toLocaleString()} · {formatSize(b.size)}
                {b.titles != null && ` · ${b.titles.toLocaleString()} titles`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href={adminApi.backupDownloadUrl(b.name)}
                className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400"
                title="Download this snapshot"
              >
                <IconDownload className="h-4 w-4" />
                <span className="hidden lg:inline">Download</span>
              </a>
              <button
                type="button"
                onClick={() => restore(b.name)}
                disabled={busy === b.name}
                className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-orange-400 hover:text-orange-400 disabled:opacity-50"
                title="Restore this snapshot (requires restart)"
              >
                <IconRestore className="h-4 w-4" />
                <span className="hidden lg:inline">{busy === b.name ? 'Restoring…' : 'Restore'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
