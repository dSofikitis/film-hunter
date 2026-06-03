async function get(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

async function send(path, method, body) {
  const res = await fetch(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}`);
  return res.json();
}

export const libraryApi = {

  search: (q, limit = 20) =>
    get(`/api/library/search?q=${encodeURIComponent(q)}&limit=${limit}`),

  getMeta: (imdbId) => get(`/api/library/meta/${encodeURIComponent(imdbId)}`),
  setMeta: (imdbId, patch) => send(`/api/library/meta/${encodeURIComponent(imdbId)}`, 'PUT', patch),

  addTag: (imdbId, tag) => send(`/api/library/tags/${encodeURIComponent(imdbId)}`, 'POST', { tag }),
  removeTag: (imdbId, tag) =>
    send(`/api/library/tags/${encodeURIComponent(imdbId)}/${encodeURIComponent(tag)}`, 'DELETE'),
  allTags: () => get('/api/library/tags'),
};

export const posterFor = (imdbId) => `/api/poster/${imdbId}`;
