import db from './db.js';
import { enrich } from './enricher.js';
import { HAS_TMDB } from './tmdb.js';

const status = {
  running: false,
  startedAt: null,
  finishedAt: null,
  total: 0,
  processed: 0,
  matched: 0,
  failed: 0,
  message: null,
  error: null,
};

const TOTAL_RE = /^Enriching (\d+) titles/;
const PROGRESS_RE = /^\s*(\d+)\/(\d+) processed, (\d+) matched, (\d+) failed/;
const DONE_RE = /^Done\. (\d+) processed, (\d+) matched, (\d+) failed/;

function onLog(line) {
  const text = String(line);
  status.message = text.trim();

  let m;
  if ((m = TOTAL_RE.exec(text))) {
    status.total = Number(m[1]);
  } else if ((m = PROGRESS_RE.exec(text))) {
    status.processed = Number(m[1]);
    status.total = Number(m[2]);
    status.matched = Number(m[3]);
    status.failed = Number(m[4]);
  } else if ((m = DONE_RE.exec(text))) {
    status.processed = Number(m[1]);
    status.matched = Number(m[2]);
    status.failed = Number(m[3]);
  }
}

export function pendingCounts() {
  const c = (cond) => db.prepare(`SELECT COUNT(*) AS c FROM titles WHERE ${cond}`).get().c;
  return {
    tmdb_id: c('tmdb_id IS NULL'),
    poster_path: c("poster_path IS NULL OR poster_path = ''"),
    overview: c("overview IS NULL OR overview = ''"),
    directors: c("directors IS NULL OR directors = ''"),
  };
}

export function getEnrichStatus() {
  return {
    ...status,
    tmdb: HAS_TMDB,
    pending: pendingCounts(),
  };
}

export function startEnrich() {
  if (status.running) {
    return { started: false, reason: 'already-running', status: getEnrichStatus() };
  }
  if (!HAS_TMDB) {
    return { started: false, reason: 'no-tmdb-key', status: getEnrichStatus() };
  }

  status.running = true;
  status.startedAt = new Date().toISOString();
  status.finishedAt = null;
  status.processed = 0;
  status.matched = 0;
  status.failed = 0;
  status.error = null;
  status.total = pendingCounts().tmdb_id;
  status.message = 'Starting…';

  enrich({ log: onLog })
    .then((res) => {
      if (res) {
        status.processed = res.processed ?? status.processed;
        status.matched = res.matched ?? status.matched;
        status.failed = res.failed ?? status.failed;
      }
    })
    .catch((err) => {
      status.error = err?.message || String(err);
      status.message = `Enrichment failed: ${status.error}`;
    })
    .finally(() => {
      status.running = false;
      status.finishedAt = new Date().toISOString();
    });

  return { started: true, status: getEnrichStatus() };
}
