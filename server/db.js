import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DB_DIR = path.join(__dirname, '..', 'data');
export const DB_PATH = path.join(DB_DIR, 'movies.db');

fs.mkdirSync(DB_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS titles (
      imdb_id        TEXT PRIMARY KEY,   -- e.g. tt1234567
      title          TEXT NOT NULL,
      original_title TEXT,
      year           INTEGER,
      type           TEXT,               -- normalized: 'movie', 'tvSeries', 'short', ...
      genre          TEXT,               -- comma-separated
      runtime        INTEGER,            -- minutes
      overview       TEXT,
      directors      TEXT,               -- comma-separated, from CSV
      imdb_rating    REAL,               -- public IMDb rating, from CSV
      num_votes      INTEGER,            -- from CSV
      release_date   TEXT,               -- ISO date, from CSV
      tmdb_id        INTEGER,
      tmdb_rating    REAL,
      poster_path    TEXT                -- TMDB relative path e.g. /abc123.jpg
    );

    CREATE TABLE IF NOT EXISTS ratings (
      imdb_id      TEXT PRIMARY KEY REFERENCES titles(imdb_id),
      user_rating  INTEGER,             -- 1–10
      rated_at     TEXT                 -- ISO date string from CSV
    );

    CREATE TABLE IF NOT EXISTS watchlist (
      imdb_id   TEXT PRIMARY KEY REFERENCES titles(imdb_id),
      added_at  TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_titles_type ON titles(type);
    CREATE INDEX IF NOT EXISTS idx_titles_year ON titles(year);
  `);
}

function enforceTmdbUniqueness() {
  const dupes = db
    .prepare('SELECT tmdb_id FROM titles WHERE tmdb_id IS NOT NULL GROUP BY tmdb_id HAVING COUNT(*) > 1')
    .all();

  const candidates = db.prepare(`
    SELECT t.imdb_id,
           (SELECT 1 FROM ratings r   WHERE r.imdb_id = t.imdb_id) AS rated,
           (SELECT 1 FROM watchlist w WHERE w.imdb_id = t.imdb_id) AS listed,
           CASE WHEN t.imdb_id LIKE 'tt%' THEN 1 ELSE 0 END         AS real_id
    FROM titles t WHERE t.tmdb_id = ?
  `);
  const unlink = db.prepare('UPDATE titles SET tmdb_id = NULL WHERE tmdb_id = ? AND imdb_id <> ?');

  for (const { tmdb_id } of dupes) {
    const rows = candidates.all(tmdb_id);

    rows.sort(
      (a, b) =>
        (b.rated || b.listed ? 1 : 0) - (a.rated || a.listed ? 1 : 0) || b.real_id - a.real_id
    );
    unlink.run(tmdb_id, rows[0].imdb_id);
  }

  try {
    db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_titles_tmdb ON titles(tmdb_id) WHERE tmdb_id IS NOT NULL');
  } catch (err) {
    console.warn('Could not create unique tmdb_id index:', err.message);
  }
}

initSchema();
enforceTmdbUniqueness();

export default db;
