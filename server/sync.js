import { tmdb, HAS_TMDB } from './tmdb.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const state = {
  nowPlaying: [],
  upcoming: [],
  lastSync: null,
  genres: new Map(),
};

let timer = null;

function mapMovie(m) {
  return {
    tmdb_id: m.id,
    title: m.title || m.original_title,
    original_title: m.original_title || null,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    release_date: m.release_date || null,
    overview: m.overview || null,
    tmdb_rating: typeof m.vote_average === 'number' ? m.vote_average : null,
    poster_path: m.poster_path || null,
    genre: (m.genre_ids || []).map((id) => state.genres.get(id)).filter(Boolean).join(', '),
    type: 'movie',
  };
}

async function loadGenres() {
  try {
    const res = await tmdb.get('/genre/movie/list');
    state.genres = new Map((res.data.genres || []).map((g) => [g.id, g.name]));
  } catch {

  }
}

async function fetchList(endpoint) {
  const res = await tmdb.get(endpoint, { params: { page: 1 } });
  return (res.data.results || []).map(mapMovie);
}

export async function syncDiscover({ log = () => {} } = {}) {
  if (!HAS_TMDB) return;
  try {
    if (state.genres.size === 0) await loadGenres();
    const [now, up] = await Promise.all([
      fetchList('/movie/now_playing'),
      fetchList('/movie/upcoming'),
    ]);
    state.nowPlaying = now;
    state.upcoming = up;
    state.lastSync = new Date().toISOString();
    log(`Discover sync: ${now.length} now playing, ${up.length} upcoming.`);
  } catch (err) {
    log(`Discover sync failed: ${err.message}`);
  }
}

export function startDiscoverSync({ log = () => {} } = {}) {
  if (!HAS_TMDB) {
    log('TMDB_API_KEY not set — New/Upcoming discovery disabled.');
    return;
  }
  syncDiscover({ log });
  timer = setInterval(() => syncDiscover({ log }), DAY_MS);
  if (timer.unref) timer.unref();
}

export function getNowPlaying() {
  return { results: state.nowPlaying, lastSync: state.lastSync };
}

export function getUpcoming() {
  return { results: state.upcoming, lastSync: state.lastSync };
}

export function findDiscoverPosterPath(tmdbId) {
  const id = Number(tmdbId);
  const hit =
    state.nowPlaying.find((m) => m.tmdb_id === id) ||
    state.upcoming.find((m) => m.tmdb_id === id);
  return hit?.poster_path || null;
}
