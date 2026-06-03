import axios from 'axios';
import 'dotenv/config';

export const TMDB_API_KEY = (process.env.TMDB_API_KEY || '').trim();
export const TMDB_READ_TOKEN = (process.env.TMDB_READ_TOKEN || '').trim();
export const HAS_TMDB = TMDB_API_KEY.length > 0 || TMDB_READ_TOKEN.length > 0;
export const TMDB_AUTH_MODE = TMDB_READ_TOKEN ? 'token' : TMDB_API_KEY ? 'key' : 'none';

export const TMDB_BASE = 'https://api.themoviedb.org/3';
export const IMAGE_BASE = 'https://image.tmdb.org/t/p';
export const POSTER_SIZE = 'w342';

export const tmdb = axios.create({
  baseURL: TMDB_BASE,
  timeout: 15000,
  ...(TMDB_READ_TOKEN
    ? { headers: { Authorization: `Bearer ${TMDB_READ_TOKEN}` } }
    : { params: { api_key: TMDB_API_KEY } }),
});

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function posterUrl(posterPath, size = POSTER_SIZE) {
  if (!posterPath) return null;
  return `${IMAGE_BASE}/${size}${posterPath}`;
}
