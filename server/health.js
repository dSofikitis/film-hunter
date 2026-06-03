import fs from 'node:fs';
import path from 'node:path';
import db from './db.js';
import { ARTWORK_DIR } from './cache.js';

const SAMPLE = 25;

function safeKey(key) {
  return String(key).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function count(sql, params) {
  return db.prepare(sql).get(params || {}).c;
}

function sample(sql, params) {
  return db.prepare(sql).all(params || {});
}

function enrichmentGaps() {
  const sections = {
    tmdb_id: 'tmdb_id IS NULL',
    poster_path: "poster_path IS NULL OR poster_path = ''",
    overview: "overview IS NULL OR overview = ''",
    directors: "directors IS NULL OR directors = ''",
  };
  const out = {};
  for (const [field, cond] of Object.entries(sections)) {
    out[field] = {
      count: count(`SELECT COUNT(*) AS c FROM titles WHERE ${cond}`),
      sample: sample(
        `SELECT imdb_id, title, year, type FROM titles WHERE ${cond}
         ORDER BY title COLLATE NOCASE LIMIT ${SAMPLE}`
      ),
    };
  }
  return out;
}

function ratedAndWatchlisted() {
  const cond = `
    FROM titles t
    JOIN ratings r   ON r.imdb_id = t.imdb_id
    JOIN watchlist w ON w.imdb_id = t.imdb_id
  `;
  return {
    count: count(`SELECT COUNT(*) AS c ${cond}`),
    sample: sample(
      `SELECT t.imdb_id, t.title, t.year, r.user_rating, w.added_at ${cond}
       ORDER BY t.title COLLATE NOCASE LIMIT ${SAMPLE}`
    ),
  };
}

function duplicates() {
  const byTitleYear = sample(`
    SELECT LOWER(title) AS k, year, COUNT(*) AS c,
           GROUP_CONCAT(imdb_id, ', ') AS imdb_ids
    FROM titles
    WHERE title IS NOT NULL AND title <> ''
    GROUP BY LOWER(title), year
    HAVING COUNT(*) > 1
    ORDER BY c DESC, k
    LIMIT ${SAMPLE}
  `);

  const byTmdb = sample(`
    SELECT tmdb_id, COUNT(*) AS c, GROUP_CONCAT(imdb_id, ', ') AS imdb_ids
    FROM titles
    WHERE tmdb_id IS NOT NULL
    GROUP BY tmdb_id
    HAVING COUNT(*) > 1
    ORDER BY c DESC
    LIMIT ${SAMPLE}
  `);

  return {
    byTitleYear: {
      count: count(`
        SELECT COUNT(*) AS c FROM (
          SELECT 1 FROM titles
          WHERE title IS NOT NULL AND title <> ''
          GROUP BY LOWER(title), year HAVING COUNT(*) > 1
        )
      `),
      sample: byTitleYear,
    },
    byTmdb: {
      count: count(`
        SELECT COUNT(*) AS c FROM (
          SELECT 1 FROM titles WHERE tmdb_id IS NOT NULL
          GROUP BY tmdb_id HAVING COUNT(*) > 1
        )
      `),
      sample: byTmdb,
    },
  };
}

function orphanRows() {
  const ratings = {
    count: count(
      'SELECT COUNT(*) AS c FROM ratings r WHERE NOT EXISTS (SELECT 1 FROM titles t WHERE t.imdb_id = r.imdb_id)'
    ),
    sample: sample(
      `SELECT r.imdb_id, r.user_rating, r.rated_at FROM ratings r
       WHERE NOT EXISTS (SELECT 1 FROM titles t WHERE t.imdb_id = r.imdb_id)
       LIMIT ${SAMPLE}`
    ),
  };
  const watchlist = {
    count: count(
      'SELECT COUNT(*) AS c FROM watchlist w WHERE NOT EXISTS (SELECT 1 FROM titles t WHERE t.imdb_id = w.imdb_id)'
    ),
    sample: sample(
      `SELECT w.imdb_id, w.added_at FROM watchlist w
       WHERE NOT EXISTS (SELECT 1 FROM titles t WHERE t.imdb_id = w.imdb_id)
       LIMIT ${SAMPLE}`
    ),
  };
  return { ratings, watchlist };
}

function badRatings() {
  const cond = 'user_rating IS NULL OR user_rating < 1 OR user_rating > 10 OR user_rating <> CAST(user_rating AS INTEGER)';
  return {
    count: count(`SELECT COUNT(*) AS c FROM ratings WHERE ${cond}`),
    sample: sample(
      `SELECT imdb_id, user_rating, rated_at FROM ratings WHERE ${cond} LIMIT ${SAMPLE}`
    ),
  };
}

function orphanArtwork() {
  let files = [];
  try {
    files = fs.readdirSync(ARTWORK_DIR).filter((n) => n.toLowerCase().endsWith('.jpg'));
  } catch {
    return { count: 0, sample: [], scanned: 0 };
  }

  const valid = new Set();
  const rows = db.prepare('SELECT imdb_id, tmdb_id FROM titles').all();
  for (const { imdb_id, tmdb_id } of rows) {
    valid.add(safeKey(imdb_id));
    if (tmdb_id != null) valid.add(safeKey(`tmdb_${tmdb_id}`));
  }

  const orphans = [];
  for (const file of files) {
    const base = file.slice(0, -4);

    if (!valid.has(base)) orphans.push(file);
  }

  return {
    count: orphans.length,
    sample: orphans.slice(0, SAMPLE),
    scanned: files.length,
  };
}

export function healthReport() {
  const totals = {
    titles: count('SELECT COUNT(*) AS c FROM titles'),
    ratings: count('SELECT COUNT(*) AS c FROM ratings'),
    watchlist: count('SELECT COUNT(*) AS c FROM watchlist'),
    enriched: count('SELECT COUNT(*) AS c FROM titles WHERE tmdb_id IS NOT NULL'),
  };

  return {
    generatedAt: new Date().toISOString(),
    totals,
    enrichmentGaps: enrichmentGaps(),
    ratedAndWatchlisted: ratedAndWatchlisted(),
    duplicates: duplicates(),
    orphanRows: orphanRows(),
    badRatings: badRatings(),
    orphanArtwork: orphanArtwork(),
  };
}

export function removeRatedFromWatchlist() {
  const info = db
    .prepare(
      'DELETE FROM watchlist WHERE imdb_id IN (SELECT imdb_id FROM ratings)'
    )
    .run();
  return { removed: Number(info.changes) || 0 };
}

export function deleteOrphanArtwork() {
  let deleted = 0;
  for (const file of listOrphanFiles()) {
    try {
      fs.rmSync(path.join(ARTWORK_DIR, file), { force: true });
      deleted++;
    } catch {

    }
  }
  return { deleted };
}

function listOrphanFiles() {
  let files = [];
  try {
    files = fs.readdirSync(ARTWORK_DIR).filter((n) => n.toLowerCase().endsWith('.jpg'));
  } catch {
    return [];
  }
  const valid = new Set();
  for (const { imdb_id, tmdb_id } of db.prepare('SELECT imdb_id, tmdb_id FROM titles').all()) {
    valid.add(safeKey(imdb_id));
    if (tmdb_id != null) valid.add(safeKey(`tmdb_${tmdb_id}`));
  }
  return files.filter((f) => !valid.has(f.slice(0, -4)));
}
