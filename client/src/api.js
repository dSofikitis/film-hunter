export const LIBRARY_CHANGED = 'filmhunter:library-changed';

function notifyLibraryChanged() {
  try {
    window.dispatchEvent(new CustomEvent(LIBRARY_CHANGED));
  } catch {
    return;
  }
}

async function get(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

async function send(path, method, body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}`);
  const data = await res.json();
  notifyLibraryChanged();
  return data;
}

export const api = {
  status: () => get('/api/status'),
  ratings: () => get('/api/ratings'),
  watchlist: () => get('/api/watchlist'),
  facets: () => get('/api/titles/meta/facets'),
  newReleases: () => get('/api/new'),
  upcoming: () => get('/api/upcoming'),

  setRating: (ref, rating) => send('/api/ratings', 'PUT', { ...ref, rating }),
  clearRating: (imdbId) => send(`/api/ratings/${imdbId}`, 'DELETE'),
  addWatchlist: (ref) => send('/api/watchlist', 'PUT', ref),
  removeWatchlist: (imdbId) => send(`/api/watchlist/${imdbId}`, 'DELETE'),

  importRatings: (file) => upload('/api/import/ratings', file),
  importWatchlist: (file) => upload('/api/import/watchlist', file),
  importCatalog: (file) => upload('/api/import/catalog', file),
  exportCatalogUrl: '/api/export/catalog',
};

async function upload(path, file) {
  const res = await fetch(path, { method: 'POST', body: file });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `Upload failed (${res.status})`);
  }
  notifyLibraryChanged();
  return data;
}

export function refOf(item) {
  return item.imdb_id ? { imdb_id: item.imdb_id } : { tmdb_id: item.tmdb_id };
}

export const posterFor = (imdbId) => `/api/poster/${imdbId}`;
export const posterForTmdb = (tmdbId) => `/api/poster/tmdb/${tmdbId}`;
