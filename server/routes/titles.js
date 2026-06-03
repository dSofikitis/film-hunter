import express from 'express';
import db from '../db.js';

const router = express.Router();

const BASE_SELECT = `
  SELECT
    t.*,
    r.user_rating AS user_rating,
    r.rated_at    AS rated_at,
    CASE WHEN r.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS is_rated,
    CASE WHEN w.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS in_watchlist,
    w.added_at    AS added_at
  FROM titles t
  LEFT JOIN ratings r   ON r.imdb_id = t.imdb_id
  LEFT JOIN watchlist w ON w.imdb_id = t.imdb_id
`;

router.get('/', (req, res) => {
  const rows = db.prepare(`${BASE_SELECT} ORDER BY t.title COLLATE NOCASE`).all();
  res.json(rows);
});

router.get('/meta/facets', (_req, res) => {
  const types = db
    .prepare('SELECT type, COUNT(*) c FROM titles WHERE type IS NOT NULL GROUP BY type ORDER BY c DESC')
    .all();

  const genreRows = db.prepare("SELECT genre FROM titles WHERE genre IS NOT NULL AND genre <> ''").all();
  const genreCounts = new Map();
  for (const { genre } of genreRows) {
    for (const g of genre.split(',').map((s) => s.trim()).filter(Boolean)) {
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    }
  }
  const genres = [...genreCounts.entries()]
    .map(([genre, c]) => ({ genre, c }))
    .sort((a, b) => b.c - a.c);

  const decades = db
    .prepare(`
      SELECT (year/10)*10 AS decade, COUNT(*) c
      FROM titles WHERE year IS NOT NULL
      GROUP BY decade ORDER BY decade DESC
    `)
    .all();

  res.json({ types, genres, decades });
});

router.get('/:id', (req, res) => {
  const row = db.prepare(`${BASE_SELECT} WHERE t.imdb_id = ?`).get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

export default router;
