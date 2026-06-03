import express from 'express';
import db from '../db.js';
import { getPoster, cachedPoster } from '../cache.js';
import { findDiscoverPosterPath } from '../sync.js';

const router = express.Router();

const getPosterPath = db.prepare('SELECT poster_path FROM titles WHERE imdb_id = ?');

async function serve(res, key, posterPath) {

  const onDisk = cachedPoster(key);
  if (!onDisk && !posterPath) return res.status(404).end();
  try {
    const file = onDisk || (await getPoster(key, posterPath));
    if (!file) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=86400');
    res.sendFile(file);
  } catch {
    res.status(502).end();
  }
}

router.get('/tmdb/:tmdbId', async (req, res) => {
  const posterPath = findDiscoverPosterPath(req.params.tmdbId);
  await serve(res, `tmdb_${req.params.tmdbId}`, posterPath);
});

router.get('/:imdbId', async (req, res) => {
  const row = getPosterPath.get(req.params.imdbId);
  await serve(res, req.params.imdbId, row?.poster_path);
});

export default router;
