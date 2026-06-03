const TYPE_LABELS = {
  movie: 'Movie',
  tvSeries: 'TV Series',
  tvMiniSeries: 'Mini Series',
  tvMovie: 'TV Movie',
  tvSpecial: 'TV Special',
  tvEpisode: 'TV Episode',
  tvShort: 'TV Short',
  short: 'Short',
  video: 'Video',
  videoGame: 'Video Game',
  musicVideo: 'Music Video',
  podcastSeries: 'Podcast',
};

export function typeLabel(type) {
  return TYPE_LABELS[type] || type || 'Title';
}

export function typeCategory(type) {
  if (type === 'movie' || type === 'tvMovie') return 'movie';
  if (typeof type === 'string' && type.startsWith('tv')) return 'tv';
  return 'other';
}

export function decadeOf(year) {
  if (!year) return null;
  return Math.floor(year / 10) * 10;
}

export function formatRuntime(mins) {
  if (!mins) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function ratingColor(rating) {
  if (rating == null) return 'text-gray-400';
  if (rating >= 8) return 'text-emerald-400';
  if (rating >= 6) return 'text-gold-400';
  if (rating >= 4) return 'text-orange-400';
  return 'text-red-400';
}
