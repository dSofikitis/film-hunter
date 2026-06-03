import db from './db.js';
import { tmdb, HAS_TMDB } from './tmdb.js';

const TITLE_SELECT = `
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
  WHERE t.imdb_id = ?
`;

const getTitleStmt = db.prepare(TITLE_SELECT);
export function getTitle(imdbId) {
  return getTitleStmt.get(imdbId) || null;
}

const localByTmdbStmt = db.prepare(`
  SELECT t.imdb_id,
         r.user_rating AS user_rating,
         CASE WHEN r.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS is_rated,
         CASE WHEN w.imdb_id IS NOT NULL THEN 1 ELSE 0 END AS in_watchlist
  FROM titles t
  LEFT JOIN ratings r   ON r.imdb_id = t.imdb_id
  LEFT JOIN watchlist w ON w.imdb_id = t.imdb_id
  WHERE t.tmdb_id = ?
`);
export function localStatusByTmdb(tmdbId) {
  return localByTmdbStmt.get(tmdbId) || null;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

const setRatingStmt = db.prepare(`
  INSERT INTO ratings (imdb_id, user_rating, rated_at)
  VALUES (:imdb_id, :user_rating, :rated_at)
  ON CONFLICT(imdb_id) DO UPDATE SET user_rating = excluded.user_rating, rated_at = excluded.rated_at
`);
const clearRatingStmt = db.prepare('DELETE FROM ratings WHERE imdb_id = ?');
const addWatchStmt = db.prepare(`
  INSERT INTO watchlist (imdb_id, added_at) VALUES (:imdb_id, :added_at)
  ON CONFLICT(imdb_id) DO NOTHING
`);
const removeWatchStmt = db.prepare('DELETE FROM watchlist WHERE imdb_id = ?');
const titleExistsStmt = db.prepare('SELECT 1 FROM titles WHERE imdb_id = ?');

export function titleExists(imdbId) {
  return !!titleExistsStmt.get(imdbId);
}

export function setRating(imdbId, rating) {

  db.exec('BEGIN');
  try {
    setRatingStmt.run({ imdb_id: imdbId, user_rating: rating, rated_at: today() });
    removeWatchStmt.run(imdbId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return getTitle(imdbId);
}

export function clearRating(imdbId) {
  clearRatingStmt.run(imdbId);
  return getTitle(imdbId);
}

export function addToWatchlist(imdbId) {
  addWatchStmt.run({ imdb_id: imdbId, added_at: today() });
  return getTitle(imdbId);
}

export function removeFromWatchlist(imdbId) {
  removeWatchStmt.run(imdbId);
  return getTitle(imdbId);
}

const findByTmdbStmt = db.prepare('SELECT imdb_id FROM titles WHERE tmdb_id = ?');
const insertTitleStmt = db.prepare(`
  INSERT INTO titles
    (imdb_id, title, original_title, year, type, genre, runtime, overview, imdb_rating, num_votes, release_date, tmdb_id, tmdb_rating, poster_path)
  VALUES
    (:imdb_id, :title, :original_title, :year, :type, :genre, :runtime, :overview, :imdb_rating, :num_votes, :release_date, :tmdb_id, :tmdb_rating, :poster_path)
  ON CONFLICT(imdb_id) DO UPDATE SET
    tmdb_id     = excluded.tmdb_id,
    tmdb_rating = excluded.tmdb_rating,
    poster_path = COALESCE(excluded.poster_path, titles.poster_path),
    overview    = COALESCE(excluded.overview, titles.overview)
`);

export async function ensureTitleFromTmdb(tmdbId) {
  const existing = findByTmdbStmt.get(tmdbId);
  if (existing) return existing.imdb_id;

  if (!HAS_TMDB) throw new Error('TMDB key required to add a discovery title');

  const { data } = await tmdb.get(`/movie/${tmdbId}`, {
    params: { append_to_response: 'external_ids' },
  });

  const imdbId = data.external_ids?.imdb_id || `tmdb${tmdbId}`;
  insertTitleStmt.run({
    imdb_id: imdbId,
    title: data.title || data.original_title || imdbId,
    original_title: data.original_title || null,
    year: data.release_date ? Number(data.release_date.slice(0, 4)) : null,
    type: 'movie',
    genre: (data.genres || []).map((g) => g.name).join(', ') || null,
    runtime: data.runtime || null,
    overview: data.overview || null,
    imdb_rating: null,
    num_votes: null,
    release_date: data.release_date || null,
    tmdb_id: data.id,
    tmdb_rating: typeof data.vote_average === 'number' ? data.vote_average : null,
    poster_path: data.poster_path || null,
  });

  return imdbId;
}
