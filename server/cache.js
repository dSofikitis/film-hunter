import fs from 'node:fs';
import path from 'node:path';
import { tmdb, posterUrl, HAS_TMDB } from './tmdb.js';
import { DB_DIR } from './db.js';

export const ARTWORK_DIR = path.join(DB_DIR, 'artworks');
fs.mkdirSync(ARTWORK_DIR, { recursive: true });

const inflight = new Map();

function safeKey(key) {
  return String(key).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function artworkPath(key) {
  return path.join(ARTWORK_DIR, `${safeKey(key)}.jpg`);
}

export function cachedPoster(key) {
  const dest = artworkPath(key);
  return fs.existsSync(dest) && fs.statSync(dest).size > 0 ? dest : null;
}

async function download(posterPath, dest) {
  const url = posterUrl(posterPath);
  const res = await tmdb.get(url, { responseType: 'arraybuffer', baseURL: '' });
  const contentType = String(res.headers['content-type'] || '');
  if (!contentType.startsWith('image/')) {
    throw new Error(`unexpected content-type: ${contentType || 'none'}`);
  }
  fs.writeFileSync(dest, Buffer.from(res.data));
  return dest;
}

export async function getPoster(key, posterPath) {
  const onDisk = cachedPoster(key);
  if (onDisk) return onDisk;
  if (!posterPath || !HAS_TMDB) return null;

  const dest = artworkPath(key);
  if (inflight.has(dest)) return inflight.get(dest);

  const p = download(posterPath, dest)
    .catch((err) => {

      try { fs.rmSync(dest, { force: true }); } catch {}
      console.error(`Poster fetch failed for ${key}:`, err.message);
      return null;
    })
    .finally(() => inflight.delete(dest));

  inflight.set(dest, p);
  return p;
}
