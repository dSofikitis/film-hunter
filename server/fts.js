import db from './db.js';

let ftsReady = false;

function setupFts() {

  db.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS titles_fts USING fts5(
      imdb_id UNINDEXED,
      title,
      original_title,
      directors,
      genre,
      overview,
      tokenize = 'unicode61'
    );

    CREATE TRIGGER IF NOT EXISTS titles_fts_ai AFTER INSERT ON titles BEGIN
      INSERT INTO titles_fts (imdb_id, title, original_title, directors, genre, overview)
      VALUES (new.imdb_id, new.title, new.original_title, new.directors, new.genre, new.overview);
    END;

    CREATE TRIGGER IF NOT EXISTS titles_fts_ad AFTER DELETE ON titles BEGIN
      DELETE FROM titles_fts WHERE imdb_id = old.imdb_id;
    END;

    CREATE TRIGGER IF NOT EXISTS titles_fts_au AFTER UPDATE ON titles BEGIN
      DELETE FROM titles_fts WHERE imdb_id = old.imdb_id;
      INSERT INTO titles_fts (imdb_id, title, original_title, directors, genre, overview)
      VALUES (new.imdb_id, new.title, new.original_title, new.directors, new.genre, new.overview);
    END;
  `);

  const count = db.prepare('SELECT COUNT(*) AS c FROM titles_fts').get().c;
  if (count === 0) {
    db.exec(`
      INSERT INTO titles_fts (imdb_id, title, original_title, directors, genre, overview)
      SELECT imdb_id, title, original_title, directors, genre, overview FROM titles;
    `);
  }

  ftsReady = true;
}

try {
  setupFts();
} catch (err) {
  ftsReady = false;
  console.warn('FTS5 unavailable — falling back to LIKE search:', err.message);
}

export const HAS_FTS = () => ftsReady;

const ROW_SELECT = `
  t.imdb_id   AS imdb_id,
  t.title     AS title,
  t.year      AS year,
  t.type      AS type,
  t.poster_path AS poster_path,
  r.user_rating AS user_rating,
  CASE WHEN w.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS in_watchlist
`;

function toMatchExpr(query) {
  const tokens = String(query)
    .toLowerCase()
    .replace(/["()*:^-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `${t}*`).join(' OR ');
}

function ftsSearch(query, limit) {
  const expr = toMatchExpr(query);
  if (!expr) return [];
  const stmt = db.prepare(`
    SELECT ${ROW_SELECT}
    FROM titles_fts f
    JOIN titles t       ON t.imdb_id = f.imdb_id
    LEFT JOIN ratings r   ON r.imdb_id = t.imdb_id
    LEFT JOIN watchlist w ON w.imdb_id = t.imdb_id
    WHERE titles_fts MATCH :expr
    ORDER BY bm25(titles_fts, 10.0, 8.0, 4.0, 2.0, 1.0)
    LIMIT :limit
  `);
  return stmt.all({ expr, limit });
}

function likeSearch(query, limit) {
  const like = `%${String(query).trim().replace(/[%_]/g, (m) => '\\' + m)}%`;
  const stmt = db.prepare(`
    SELECT ${ROW_SELECT}
    FROM titles t
    LEFT JOIN ratings r   ON r.imdb_id = t.imdb_id
    LEFT JOIN watchlist w ON w.imdb_id = t.imdb_id
    WHERE t.title          LIKE :like ESCAPE '\\'
       OR t.original_title LIKE :like ESCAPE '\\'
       OR t.directors      LIKE :like ESCAPE '\\'
       OR t.genre          LIKE :like ESCAPE '\\'
    ORDER BY t.title COLLATE NOCASE
    LIMIT :limit
  `);
  return stmt.all({ like, limit });
}

export function search(query, limit = 20) {
  const q = String(query || '').trim();
  if (!q) return [];
  const n = Math.min(Math.max(Number(limit) || 20, 1), 50);

  if (ftsReady) {
    try {
      return ftsSearch(q, n);
    } catch (err) {

      console.warn('FTS search failed, falling back to LIKE:', err.message);
    }
  }
  return likeSearch(q, n);
}
