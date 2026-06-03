async function get(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

export const discovery = {

  recommendations: () => get('/api/tmdb/recommendations'),
  refreshRecommendations: () => get('/api/tmdb/recommendations?refresh=1'),

  search: (q, { includeTv = false } = {}) =>
    get(`/api/tmdb/search?q=${encodeURIComponent(q)}${includeTv ? '&tv=1' : ''}`),

  providers: (imdbId) => get(`/api/titles/${encodeURIComponent(imdbId)}/providers`),
  videos: (imdbId) => get(`/api/titles/${encodeURIComponent(imdbId)}/videos`),
};

const IMAGE_BASE = 'https://image.tmdb.org/t/p';

export function posterForItem(item, size = 'w342') {
  if (!item) return null;
  if (item.imdb_id) return `/api/poster/${item.imdb_id}`;
  if (item.poster_path) return `${IMAGE_BASE}/${size}${item.poster_path}`;
  if (item.tmdb_id != null) return `/api/poster/tmdb/${item.tmdb_id}`;
  return null;
}
