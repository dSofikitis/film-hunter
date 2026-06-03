import express from 'express';
import db from '../db.js';
import { tmdb, HAS_TMDB, sleep } from '../tmdb.js';
import { localStatusByTmdb } from '../library.js';

const router = express.Router();

const REFRESH_MS = 6 * 60 * 60 * 1000;
const RATE_LIMIT_MS = 30;
const MAX_SEEDS = 25;
const MAX_RESULTS = 40;

const selectSeeds = db.prepare(`
  SELECT t.tmdb_id, t.title, r.user_rating
  FROM ratings r
  JOIN titles t ON t.imdb_id = r.imdb_id
  WHERE r.user_rating >= 8 AND t.tmdb_id IS NOT NULL
  ORDER BY r.user_rating DESC, r.rated_at DESC
`);

const localTmdbIds = db.prepare('SELECT tmdb_id FROM titles WHERE tmdb_id IS NOT NULL');

let cache = { results: [], computedAt: 0, seeds: 0 };
let inflight = null;

function sample(rows, n) {
  const a = rows.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function mapMovie(m) {
  return {
    tmdb_id: m.id,
    title: m.title || m.original_title || null,
    original_title: m.original_title || null,
    year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
    release_date: m.release_date || null,
    overview: m.overview || null,
    tmdb_rating: typeof m.vote_average === 'number' ? m.vote_average : null,
    poster_path: m.poster_path || null,
    type: 'movie',
  };
}

async function computeRecommendations() {
  const allSeeds = selectSeeds.all();
  if (allSeeds.length === 0) {
    return { results: [], seeds: 0 };
  }

  const localIds = new Set(localTmdbIds.all().map((r) => r.tmdb_id));
  const seeds = sample(allSeeds, MAX_SEEDS);

  const candidates = new Map();

  for (const seed of seeds) {
    let results = [];
    try {
      const res = await tmdb.get(`/movie/${seed.tmdb_id}/recommendations`, {
        params: { page: 1 },
      });
      results = res.data.results || [];
    } catch {

      await sleep(RATE_LIMIT_MS);
      continue;
    }

    for (const m of results) {
      if (!m || typeof m.id !== 'number') continue;
      if (localIds.has(m.id)) continue;

      const entry = candidates.get(m.id) || {
        movie: mapMovie(m),
        recommenders: 0,
        ratingSum: 0,
      };
      entry.recommenders += 1;
      entry.ratingSum += seed.user_rating;
      candidates.set(m.id, entry);
    }

    await sleep(RATE_LIMIT_MS);
  }

  const scored = [...candidates.values()].map((e) => {
    const avgSeedRating = e.ratingSum / e.recommenders;
    return {
      ...e.movie,
      rec_count: e.recommenders,
      rec_avg_rating: Number(avgSeedRating.toFixed(2)),
      score: Number((e.recommenders * (avgSeedRating / 10)).toFixed(4)),
    };
  });

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.rec_count - a.rec_count ||
      (b.tmdb_rating || 0) - (a.tmdb_rating || 0)
  );

  const top = scored.slice(0, MAX_RESULTS);

  return { results: top, seeds: seeds.length };
}

async function getRecommendations({ force = false } = {}) {
  const fresh = Date.now() - cache.computedAt < REFRESH_MS;
  if (!force && fresh && cache.computedAt > 0) return cache;
  if (inflight) return inflight;

  inflight = computeRecommendations()
    .then(({ results, seeds }) => {
      cache = { results, computedAt: Date.now(), seeds };
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

router.get('/tmdb/recommendations', async (req, res) => {
  if (!HAS_TMDB) {
    return res.json({ enabled: false, results: [], seeds: 0, lastSync: null });
  }
  try {
    const force = req.query.refresh === '1' || req.query.refresh === 'true';
    const { results, computedAt, seeds } = await getRecommendations({ force });

    res.json({
      enabled: true,
      results: results.map((m) => ({ ...m, ...(localStatusByTmdb(m.tmdb_id) || {}) })),
      seeds,
      lastSync: computedAt ? new Date(computedAt).toISOString() : null,
    });
  } catch (err) {
    res.status(502).json({ enabled: true, error: 'Could not build recommendations', results: [] });
  }
});

export default router;
