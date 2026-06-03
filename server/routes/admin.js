import express from 'express';
import fs from 'node:fs';
import db from '../db.js';
import {
  listBackups,
  createBackup,
  restoreBackup,
  resolveBackup,
} from '../backup.js';
import {
  healthReport,
  removeRatedFromWatchlist,
  deleteOrphanArtwork,
} from '../health.js';
import { getEnrichStatus, startEnrich } from '../enrichTask.js';

const router = express.Router();

router.get('/backups', (_req, res) => {
  try {
    res.json({ backups: listBackups() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/backups', (_req, res) => {
  try {
    res.json({ ok: true, backup: createBackup() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/backups/:name/restore', (req, res) => {
  try {
    const result = restoreBackup(req.params.name);
    res.json({ ok: true, ...result });
  } catch (err) {
    const status = /invalid|not found/i.test(err.message) ? 400 : 500;
    res.status(status).json({ ok: false, error: err.message });
  }
});

router.get('/backups/:name/download', (req, res) => {
  let abs;
  try {
    abs = resolveBackup(req.params.name);
  } catch {
    return res.status(400).json({ error: 'Invalid backup name' });
  }
  if (!fs.existsSync(abs)) return res.status(404).json({ error: 'Backup not found' });
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${req.params.name}"`);
  res.sendFile(abs, (err) => {
    if (err && !res.headersSent) res.status(500).end();
  });
});

router.get('/health', (_req, res) => {
  try {
    res.json(healthReport());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const FIXES = {
  removeRatedFromWatchlist,
  deleteOrphanArtwork,
};

router.post('/health/fix', (req, res) => {
  const action = req.body?.action;
  const fix = FIXES[action];
  if (!fix) {
    return res.status(400).json({ ok: false, error: `Unknown fix action: ${action}` });
  }
  try {
    res.json({ ok: true, action, result: fix() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/enrich/status', (_req, res) => {
  res.json(getEnrichStatus());
});

router.post('/enrich/run', (_req, res) => {
  try {
    res.json(startEnrich());
  } catch (err) {
    res.status(500).json({ started: false, error: err.message });
  }
});

const today = () => new Date().toISOString().slice(0, 10);

function csvField(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows) {
  return rows.map((r) => r.map(csvField).join(',')).join('\r\n') + '\r\n';
}

function sendCsv(res, filename, csv) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
}

router.get('/export/json', (_req, res) => {
  try {
    const titles = db
      .prepare(
        `SELECT imdb_id, title, original_title, year, type, genre, runtime, overview,
                directors, imdb_rating, num_votes, release_date, tmdb_id, tmdb_rating, poster_path
         FROM titles ORDER BY title COLLATE NOCASE`
      )
      .all();
    const ratings = db
      .prepare('SELECT imdb_id, user_rating, rated_at FROM ratings ORDER BY rated_at DESC')
      .all();
    const watchlist = db
      .prepare('SELECT imdb_id, added_at FROM watchlist ORDER BY added_at DESC')
      .all();

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="film-hunter-${today()}.json"`);
    res.send(
      JSON.stringify(
        { exportedAt: new Date().toISOString(), titles, ratings, watchlist },
        null,
        2
      )
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const RATINGS_HEADER = [
  'Const', 'Your Rating', 'Date Rated', 'Title', 'Original Title', 'Title Type',
  'IMDb Rating', 'Runtime (mins)', 'Year', 'Genres', 'Num Votes', 'Release Date', 'Directors',
];

router.get('/export/ratings.csv', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT t.imdb_id, r.user_rating, r.rated_at, t.title, t.original_title, t.type,
                t.imdb_rating, t.runtime, t.year, t.genre, t.num_votes, t.release_date, t.directors
         FROM ratings r JOIN titles t ON t.imdb_id = r.imdb_id
         ORDER BY r.rated_at DESC`
      )
      .all();
    const out = [RATINGS_HEADER];
    for (const r of rows) {
      out.push([
        r.imdb_id, r.user_rating, r.rated_at, r.title, r.original_title, r.type,
        r.imdb_rating, r.runtime, r.year, r.genre, r.num_votes, r.release_date, r.directors,
      ]);
    }
    sendCsv(res, `ratings-${today()}.csv`, toCsv(out));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const WATCHLIST_HEADER = [
  'Position', 'Const', 'Created', 'Modified', 'Description', 'Title', 'Title Type',
  'IMDb Rating', 'Runtime (mins)', 'Year', 'Genres', 'Num Votes', 'Release Date', 'Directors',
];

router.get('/export/watchlist.csv', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT w.imdb_id, w.added_at, t.title, t.type, t.imdb_rating, t.runtime,
                t.year, t.genre, t.num_votes, t.release_date, t.directors
         FROM watchlist w JOIN titles t ON t.imdb_id = w.imdb_id
         ORDER BY w.added_at DESC`
      )
      .all();
    const out = [WATCHLIST_HEADER];
    rows.forEach((r, i) => {
      out.push([
        i + 1, r.imdb_id, r.added_at, r.added_at, '', r.title, r.type,
        r.imdb_rating, r.runtime, r.year, r.genre, r.num_votes, r.release_date, r.directors,
      ]);
    });
    sendCsv(res, `watchlist-${today()}.csv`, toCsv(out));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const LETTERBOXD_HEADER = ['imdbID', 'Title', 'Year', 'Rating', 'WatchedDate'];

router.get('/export/letterboxd.csv', (_req, res) => {
  try {
    const rows = db
      .prepare(
        `SELECT t.imdb_id, t.title, t.year, r.user_rating, r.rated_at
         FROM ratings r JOIN titles t ON t.imdb_id = r.imdb_id
         ORDER BY r.rated_at DESC`
      )
      .all();
    const out = [LETTERBOXD_HEADER];
    for (const r of rows) {

      const rating = r.user_rating != null ? (r.user_rating / 2).toFixed(1) : '';
      out.push([r.imdb_id, r.title, r.year, rating, r.rated_at || '']);
    }
    sendCsv(res, `letterboxd-${today()}.csv`, toCsv(out));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
