import express from 'express';
import { tmdb, HAS_TMDB } from '../tmdb.js';
import { localStatusByTmdb } from '../library.js';

const router = express.Router();

const genreCache = { movie: null, tv: null };

async function genreMap(kind) {
  if (genreCache[kind]) return genreCache[kind];
  try {
    const res = await tmdb.get(`/genre/${kind}/list`);
    genreCache[kind] = new Map((res.data.genres || []).map((g) => [g.id, g.name]));
  } catch {
    genreCache[kind] = new Map();
  }
  return genreCache[kind];
}

function mapMovie(m, genres) {
  return {
    tmdb_id: m.id,
    title: m.title || m.original_title || null,
    original_title: m.original_title || null,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    release_date: m.release_date || null,
    overview: m.overview || null,
    tmdb_rating: typeof m.vote_average === 'number' ? m.vote_average : null,
    poster_path: m.poster_path || null,
    genre: (m.genre_ids || []).map((id) => genres.get(id)).filter(Boolean).join(', ') || null,
    type: 'movie',
  };
}

function mapTv(m, genres) {
  const date = m.first_air_date || null;
  return {
    tmdb_id: m.id,
    title: m.name || m.original_name || null,
    original_title: m.original_name || null,
    year: date ? Number(date.slice(0, 4)) : null,
    release_date: date,
    overview: m.overview || null,
    tmdb_rating: typeof m.vote_average === 'number' ? m.vote_average : null,
    poster_path: m.poster_path || null,
    genre: (m.genre_ids || []).map((id) => genres.get(id)).filter(Boolean).join(', ') || null,
    type: 'tvSeries',
  };
}

router.get('/tmdb/search', async (req, res) => {
  if (!HAS_TMDB) {
    return res.json({ enabled: false, results: [] });
  }

  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ enabled: true, results: [] });

  const includeTv = req.query.tv === '1' || req.query.tv === 'true';

  try {
    const calls = [tmdb.get('/search/movie', { params: { query: q, page: 1, include_adult: false } })];
    if (includeTv) {
      calls.push(tmdb.get('/search/tv', { params: { query: q, page: 1, include_adult: false } }));
    }
    const [movieRes, tvRes] = await Promise.all(calls);

    const movieGenres = await genreMap('movie');
    let mapped = (movieRes.data.results || []).map((m) => mapMovie(m, movieGenres));

    if (tvRes) {
      const tvGenres = await genreMap('tv');
      mapped = mapped.concat((tvRes.data.results || []).map((m) => mapTv(m, tvGenres)));
    }

    mapped.sort(
      (a, b) =>
        (b.poster_path ? 1 : 0) - (a.poster_path ? 1 : 0) ||
        (b.tmdb_rating || 0) - (a.tmdb_rating || 0)
    );

    const results = mapped.map((m) => ({ ...m, ...(localStatusByTmdb(m.tmdb_id) || {}) }));
    res.json({ enabled: true, query: q, results });
  } catch (err) {
    res.status(502).json({ enabled: true, error: 'TMDB search failed', results: [] });
  }
});

export default router;
