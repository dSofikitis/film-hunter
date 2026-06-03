import express from 'express';
import db from '../db.js';

const router = express.Router();

const RATED_JOIN = `
  FROM ratings r
  JOIN titles t ON t.imdb_id = r.imdb_id
`;

function splitList(value) {
  if (!value) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function round(n, places = 2) {
  if (n == null || Number.isNaN(n)) return null;
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function typeCategory(type) {
  if (type === 'movie' || type === 'tvMovie') return 'movie';
  if (typeof type === 'string' && type.startsWith('tv')) return 'tv';
  return 'other';
}

router.get('/summary', (_req, res) => {
  try {
    const totalRated = db.prepare('SELECT COUNT(*) c FROM ratings').get().c;
    const totalWatchlist = db.prepare('SELECT COUNT(*) c FROM watchlist').get().c;

    const minutes =
      db
        .prepare(`SELECT COALESCE(SUM(t.runtime), 0) m ${RATED_JOIN} WHERE t.runtime IS NOT NULL`)
        .get().m || 0;

    const ratingRows = db
      .prepare(`SELECT r.user_rating AS ur, t.imdb_rating AS ir, t.type AS type ${RATED_JOIN}`)
      .all();

    const userRatings = ratingRows.map((row) => row.ur).filter((v) => v != null);
    const avg = userRatings.length
      ? userRatings.reduce((a, b) => a + b, 0) / userRatings.length
      : null;
    const med = median(userRatings);

    const distribution = Array.from({ length: 10 }, (_, i) => ({ rating: i + 1, count: 0 }));
    for (const v of userRatings) {
      if (v >= 1 && v <= 10) distribution[v - 1].count += 1;
    }

    const typeSplit = { movie: 0, tv: 0, other: 0 };
    let miniCount = 0;
    for (const row of ratingRows) {
      typeSplit[typeCategory(row.type)] += 1;
      if (row.type === 'tvMiniSeries') miniCount += 1;
    }

    const deltaRows = ratingRows.filter((row) => row.ur != null && row.ir != null);
    const deltas = deltaRows.map((row) => row.ur - row.ir);
    const avgDelta = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;

    let deltaLabel = null;
    if (avgDelta != null) {
      const magnitude = round(Math.abs(avgDelta), 2);
      if (Math.abs(avgDelta) < 0.05) {
        deltaLabel = 'You rate right in line with the crowd';
      } else {
        deltaLabel = `You rate ${magnitude} ${avgDelta < 0 ? 'below' : 'above'} the crowd`;
      }
    }

    const enriched = db
      .prepare('SELECT COUNT(*) c FROM titles WHERE tmdb_id IS NOT NULL')
      .get().c;

    res.json({
      totalRated,
      totalWatchlist,
      minutesWatched: minutes,
      hoursWatched: round(minutes / 60, 1),
      avgRating: round(avg, 2),
      medianRating: round(med, 2),
      distribution,
      typeSplit: {
        movie: typeSplit.movie,
        tv: typeSplit.tv,
        other: typeSplit.other,
        mini: miniCount,
      },
      enriched,
      avgDelta: round(avgDelta, 2),
      deltaSampleSize: deltaRows.length,
      deltaLabel,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute summary' });
  }
});

router.get('/genres', (_req, res) => {
  try {
    const ratedRows = db
      .prepare(`SELECT t.genre AS genre, r.user_rating AS ur ${RATED_JOIN}`)
      .all();

    const stats = new Map();
    for (const row of ratedRows) {
      for (const g of splitList(row.genre)) {
        const cur = stats.get(g) || { count: 0, sum: 0, n: 0 };
        cur.count += 1;
        if (row.ur != null) {
          cur.sum += row.ur;
          cur.n += 1;
        }
        stats.set(g, cur);
      }
    }

    const watchRows = db
      .prepare(`
        SELECT t.genre AS genre
        FROM watchlist w
        JOIN titles t ON t.imdb_id = w.imdb_id
      `)
      .all();
    const watchCounts = new Map();
    for (const row of watchRows) {
      for (const g of splitList(row.genre)) {
        watchCounts.set(g, (watchCounts.get(g) || 0) + 1);
      }
    }

    const allGenres = new Set([...stats.keys(), ...watchCounts.keys()]);
    const genres = [...allGenres]
      .map((genre) => {
        const s = stats.get(genre) || { count: 0, sum: 0, n: 0 };
        return {
          genre,
          count: s.count,
          avgRating: s.n ? round(s.sum / s.n, 2) : null,
          watchlistCount: watchCounts.get(genre) || 0,
        };
      })
      .sort((a, b) => b.count - a.count || (b.avgRating || 0) - (a.avgRating || 0));

    res.json({ genres });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute genres' });
  }
});

router.get('/decades', (_req, res) => {
  try {
    const rows = db
      .prepare(`
        SELECT (t.year / 10) * 10 AS decade,
               COUNT(*) AS count,
               AVG(r.user_rating) AS avgRating
        ${RATED_JOIN}
        WHERE t.year IS NOT NULL
        GROUP BY decade
        ORDER BY decade ASC
      `)
      .all()
      .map((row) => ({
        decade: row.decade,
        count: row.count,
        avgRating: round(row.avgRating, 2),
      }));

    res.json({ decades: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute decades' });
  }
});

router.get('/directors', (req, res) => {
  try {
    let limit = Number.parseInt(req.query.limit, 10);
    if (!Number.isFinite(limit) || limit <= 0) limit = 20;
    limit = Math.min(limit, 100);

    const rows = db
      .prepare(`SELECT t.directors AS directors, r.user_rating AS ur ${RATED_JOIN}`)
      .all();

    const stats = new Map();
    for (const row of rows) {
      for (const d of splitList(row.directors)) {
        const cur = stats.get(d) || { count: 0, sum: 0, n: 0 };
        cur.count += 1;
        if (row.ur != null) {
          cur.sum += row.ur;
          cur.n += 1;
        }
        stats.set(d, cur);
      }
    }

    const directors = [...stats.entries()]
      .map(([director, s]) => ({
        director,
        count: s.count,
        avgRating: s.n ? round(s.sum / s.n, 2) : null,
      }))

      .filter((d) => d.count >= 2)
      .sort((a, b) => b.count - a.count || (b.avgRating || 0) - (a.avgRating || 0))
      .slice(0, limit);

    res.json({ directors });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute directors' });
  }
});

router.get('/controversial', (req, res) => {
  try {
    let minVotes = Number.parseInt(req.query.minVotes, 10);
    if (!Number.isFinite(minVotes) || minVotes < 0) minVotes = 5000;

    let limit = Number.parseInt(req.query.limit, 10);
    if (!Number.isFinite(limit) || limit <= 0) limit = 12;
    limit = Math.min(limit, 50);

    const base = `
      SELECT t.imdb_id, t.title, t.year, t.type, t.poster_path, t.tmdb_id,
             t.num_votes, t.imdb_rating, r.user_rating,
             (r.user_rating - t.imdb_rating) AS delta
      ${RATED_JOIN}
      WHERE t.imdb_rating IS NOT NULL
        AND r.user_rating IS NOT NULL
        AND t.num_votes >= :minVotes
    `;

    const below = db
      .prepare(`${base} ORDER BY delta ASC LIMIT :limit`)
      .all({ minVotes, limit })
      .map((row) => ({ ...row, delta: round(row.delta, 1) }));

    const above = db
      .prepare(`${base} ORDER BY delta DESC LIMIT :limit`)
      .all({ minVotes, limit })
      .map((row) => ({ ...row, delta: round(row.delta, 1) }));

    res.json({ minVotes, below, above });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute controversial picks' });
  }
});

router.get('/timeline', (_req, res) => {
  try {
    const byYear = db
      .prepare(`
        SELECT substr(rated_at, 1, 4) AS year, COUNT(*) AS count
        FROM ratings
        WHERE rated_at IS NOT NULL AND length(rated_at) >= 4
        GROUP BY year
        ORDER BY year ASC
      `)
      .all()
      .map((row) => ({ year: Number(row.year), count: row.count }));

    const byMonth = db
      .prepare(`
        SELECT substr(rated_at, 1, 7) AS month, COUNT(*) AS count
        FROM ratings
        WHERE rated_at IS NOT NULL AND length(rated_at) >= 7
        GROUP BY month
        ORDER BY month ASC
      `)
      .all();

    res.json({ byYear, byMonth });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute timeline' });
  }
});

router.get('/years/:year', (req, res) => {
  try {
    const year = String(req.params.year);
    if (!/^\d{4}$/.test(year)) {
      return res.status(400).json({ error: 'Year must be a 4-digit value' });
    }

    const rows = db
      .prepare(`
        SELECT t.imdb_id, t.title, t.year, t.type, t.poster_path, t.tmdb_id,
               t.genre, t.directors, t.runtime, t.imdb_rating, t.num_votes,
               r.user_rating, r.rated_at
        ${RATED_JOIN}
        WHERE substr(r.rated_at, 1, 4) = :year
      `)
      .all({ year });

    if (!rows.length) {
      return res.json({
        year: Number(year),
        count: 0,
        hoursWatched: 0,
        avgRating: null,
        top: [],
        bottom: [],
        topGenre: null,
        topDirector: null,
        mostControversial: null,
      });
    }

    const minutes = rows.reduce((acc, row) => acc + (row.runtime || 0), 0);
    const rated = rows.filter((row) => row.user_rating != null);
    const avg = rated.length
      ? rated.reduce((a, row) => a + row.user_rating, 0) / rated.length
      : null;

    const lite = (row) => ({
      imdb_id: row.imdb_id,
      title: row.title,
      year: row.year,
      type: row.type,
      poster_path: row.poster_path,
      tmdb_id: row.tmdb_id,
      user_rating: row.user_rating,
      imdb_rating: row.imdb_rating,
      rated_at: row.rated_at,
    });

    const byRating = [...rated].sort(
      (a, b) => b.user_rating - a.user_rating || (b.num_votes || 0) - (a.num_votes || 0)
    );
    const top = byRating.slice(0, 5).map(lite);
    const bottom = byRating
      .slice(-5)
      .reverse()
      .map(lite);

    const genreCounts = new Map();
    for (const row of rows) {
      for (const g of splitList(row.genre)) {
        genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
      }
    }
    const topGenreEntry = [...genreCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topGenre = topGenreEntry ? { genre: topGenreEntry[0], count: topGenreEntry[1] } : null;

    const directorCounts = new Map();
    for (const row of rows) {
      for (const d of splitList(row.directors)) {
        directorCounts.set(d, (directorCounts.get(d) || 0) + 1);
      }
    }
    const topDirEntry = [...directorCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    const topDirector = topDirEntry ? { director: topDirEntry[0], count: topDirEntry[1] } : null;

    let mostControversial = null;
    let bestAbs = -1;
    for (const row of rows) {
      if (row.user_rating == null || row.imdb_rating == null) continue;
      if ((row.num_votes || 0) < 1000) continue;
      const d = row.user_rating - row.imdb_rating;
      if (Math.abs(d) > bestAbs) {
        bestAbs = Math.abs(d);
        mostControversial = { ...lite(row), delta: round(d, 1) };
      }
    }

    res.json({
      year: Number(year),
      count: rows.length,
      minutesWatched: minutes,
      hoursWatched: round(minutes / 60, 1),
      avgRating: round(avg, 2),
      top,
      bottom,
      topGenre,
      topDirector,
      mostControversial,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute year in review' });
  }
});

export default router;
