async function get(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

async function send(path, method = 'POST', body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `${method} ${path} -> ${res.status}`);
  }
  return data;
}

export const adminApi = {

  listBackups: () => get('/api/backups'),
  createBackup: () => send('/api/backups', 'POST'),
  restoreBackup: (name) => send(`/api/backups/${encodeURIComponent(name)}/restore`, 'POST'),
  backupDownloadUrl: (name) => `/api/backups/${encodeURIComponent(name)}/download`,

  health: () => get('/api/health'),
  fix: (action) => send('/api/health/fix', 'POST', { action }),

  enrichStatus: () => get('/api/enrich/status'),
  runEnrich: () => send('/api/enrich/run', 'POST'),

  exportJsonUrl: '/api/export/json',
  exportRatingsCsvUrl: '/api/export/ratings.csv',
  exportWatchlistCsvUrl: '/api/export/watchlist.csv',
  exportLetterboxdCsvUrl: '/api/export/letterboxd.csv',
};
