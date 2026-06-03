import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from './db.js';
import { tmdb, sleep, HAS_TMDB } from './tmdb.js';

const RATE_LIMIT_MS = 30;

const selectPending = db.prepare(`
  SELECT imdb_id, type, overview FROM titles WHERE tmdb_id IS NULL
`);

const updateTitle = db.prepare(`
  UPDATE titles SET
    tmdb_id     = :tmdb_id,
    tmdb_rating = :tmdb_rating,
    poster_path = :poster_path,
    overview    = COALESCE(:overview, overview)
  WHERE imdb_id = :imdb_id
`);

function pickResult(data, type) {
  const isTv = typeof type === 'string' && type.startsWith('tv');
  const movie = data.movie_results?.[0];
  const tv = data.tv_results?.[0];
  if (isTv) return tv || movie || null;
  return movie || tv || null;
}

async function findByImdb(imdbId, attempt = 0) {
  try {
    const res = await tmdb.get(`/find/${imdbId}`, {
      params: { external_source: 'imdb_id' },
    });
    return res.data;
  } catch (err) {
    const status = err.response?.status;
    if (status === 429 && attempt < 3) {
      const retryAfter = Number(err.response.headers['retry-after'] || 1);
      await sleep((retryAfter + 0.5) * 1000);
      return findByImdb(imdbId, attempt + 1);
    }
    throw err;
  }
}

export async function enrich({ log = console.log } = {}) {
  if (!HAS_TMDB) {
    log('TMDB_API_KEY is not set — skipping enrichment. Add it to .env and rerun `npm run enrich`.');
    return { processed: 0, matched: 0, skipped: 0 };
  }

  const pending = selectPending.all();
  log(`Enriching ${pending.length} titles missing TMDB data...`);

  let processed = 0;
  let matched = 0;
  let failed = 0;

  for (const row of pending) {
    try {
      const data = await findByImdb(row.imdb_id);
      const hit = pickResult(data, row.type);
      if (hit) {
        updateTitle.run({
          imdb_id: row.imdb_id,
          tmdb_id: hit.id,
          tmdb_rating: typeof hit.vote_average === 'number' ? hit.vote_average : null,
          poster_path: hit.poster_path || null,
          overview: hit.overview || null,
        });
        matched++;
      }
    } catch (err) {
      failed++;
      if (failed <= 10) log(`  ! ${row.imdb_id}: ${err.message}`);
    }

    processed++;
    if (processed % 100 === 0) {
      log(`  ${processed}/${pending.length} processed, ${matched} matched, ${failed} failed`);
    }
    await sleep(RATE_LIMIT_MS);
  }

  log(`Done. ${processed} processed, ${matched} matched, ${failed} failed.`);
  return { processed, matched, failed };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  enrich().catch((err) => {
    console.error('Enrichment crashed:', err);
    process.exit(1);
  });
}
