import express from 'express';
import db from '../db.js';
import { addToWatchlist, removeFromWatchlist, ensureTitleFromTmdb, titleExists } from '../library.js';

const router = express.Router();

router.get('/', (_req, res) => {
  const rows = db
    .prepare(`
      SELECT t.*, w.added_at, 1 AS in_watchlist,
             r.user_rating, r.rated_at,
             CASE WHEN r.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS is_rated
      FROM watchlist w
      JOIN titles t      ON t.imdb_id = w.imdb_id
      LEFT JOIN ratings r ON r.imdb_id = w.imdb_id
      ORDER BY w.added_at DESC
    `)
    .all();
  res.json(rows);
});

router.put('/', async (req, res) => {
  const { imdb_id, tmdb_id } = req.body || {};
  if (imdb_id == null && tmdb_id == null) {
    return res.status(400).json({ error: 'imdb_id or tmdb_id required' });
  }
  try {
    let id = imdb_id;
    if (!id && tmdb_id != null) id = await ensureTitleFromTmdb(tmdb_id);
    if (!id || !titleExists(id)) return res.status(404).json({ error: 'unknown title' });
    res.json(addToWatchlist(id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:imdbId', (req, res) => {
  if (!titleExists(req.params.imdbId)) return res.status(404).json({ error: 'unknown title' });
  res.json(removeFromWatchlist(req.params.imdbId));
});

export default router;
