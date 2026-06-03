async function get(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

export const statsApi = {
  summary: () => get('/api/stats/summary'),
  genres: () => get('/api/stats/genres'),
  decades: () => get('/api/stats/decades'),
  directors: (limit = 20) => get(`/api/stats/directors?limit=${limit}`),
  controversial: (limit = 12, minVotes = 5000) =>
    get(`/api/stats/controversial?limit=${limit}&minVotes=${minVotes}`),
  timeline: () => get('/api/stats/timeline'),
  yearReview: (year) => get(`/api/stats/years/${year}`),
};
