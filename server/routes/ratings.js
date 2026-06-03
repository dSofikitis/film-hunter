import express from 'express';
import db from '../db.js';
import { setRating, clearRating, ensureTitleFromTmdb, titleExists } from '../library.js';

const router = express.Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT t.*, r.user_rating, r.rated_at, 1 AS is_rated,
             CASE WHEN w.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS in_watchlist
      FROM ratings r
      JOIN titles t       ON t.imdb_id = r.imdb_id
      LEFT JOIN watchlist w ON w.imdb_id = r.imdb_id
      ORDER BY r.rated_at DESC
    `)
    .all();
  res.json(rows);
});

router.put('/', async (req, res) => {
  const { imdb_id, tmdb_id, rating } = req.body || {};
  if (imdb_id == null && tmdb_id == null) {
    return res.status(400).json({ error: 'imdb_id or tmdb_id required' });
  }
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 10) {
    return res.status(400).json({ error: 'rating must be an integer 1–10' });
  }
  try {
    let id = imdb_id;
    if (!id && tmdb_id != null) id = await ensureTitleFromTmdb(tmdb_id);
    if (!id || !titleExists(id)) return res.status(404).json({ error: 'unknown title' });
    res.json(setRating(id, r));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:imdbId', (req, res) => {
  if (!titleExists(req.params.imdbId)) return res.status(404).json({ error: 'unknown title' });
  res.json(clearRating(req.params.imdbId));
});

export default router;
