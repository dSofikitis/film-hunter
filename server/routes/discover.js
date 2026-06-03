import express from 'express';
import { getNowPlaying, getUpcoming } from '../sync.js';
import { localStatusByTmdb } from '../library.js';
import { HAS_TMDB } from '../tmdb.js';

const router = express.Router();

function annotate(payload) {
  return {
    ...payload,
    results: payload.results.map((m) => ({ ...m, ...(localStatusByTmdb(m.tmdb_id) || {}) })),
  };
}

router.get('/new', (_req, res) => {
  res.json({ enabled: HAS_TMDB, ...annotate(getNowPlaying()) });
});

router.get('/upcoming', (_req, res) => {
  res.json({ enabled: HAS_TMDB, ...annotate(getUpcoming()) });
});

export default router;
