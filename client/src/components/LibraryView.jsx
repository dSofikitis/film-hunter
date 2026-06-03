import { useEffect, useMemo, useState } from 'react';
import TitleCard from './TitleCard.jsx';
import TitleModal from './TitleModal.jsx';
import FilterBar from './FilterBar.jsx';
import { api, posterFor } from '../api.js';
import { typeCategory } from '../lib.js';
import usePrefs, { densityGridClass } from '../hooks/usePrefs.js';

export default function LibraryView({ load, sortOptions, defaultSort, showRatingFilter, context }) {
  const [items, setItems] = useState(null);
  const [facets, setFacets] = useState(null);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState('');
  const [typeCat, setTypeCat] = useState('all');
  const [genre, setGenre] = useState('');
  const [decade, setDecade] = useState('');
  const [minRating, setMinRating] = useState('0');

  const [sort, setSort] = usePrefs(`sort:${context}`, defaultSort);
  const [density, setDensity] = usePrefs('library:density', 'comfortable');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([load(), api.facets()])
      .then(([data, f]) => {
        if (!alive) return;
        setItems(data);
        setFacets(f);
      })
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [load]);

  const filtered = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    const min = Number(minRating);

    let out = items.filter((it) => {
      if (q && !(it.title || '').toLowerCase().includes(q) && !(it.original_title || '').toLowerCase().includes(q))
        return false;
      if (typeCat !== 'all' && typeCategory(it.type) !== typeCat) return false;
      if (genre && !(it.genre || '').split(',').map((s) => s.trim()).includes(genre)) return false;
      if (decade && Math.floor((it.year || 0) / 10) * 10 !== Number(decade)) return false;
      if (showRatingFilter && min > 0 && (it.user_rating || 0) < min) return false;
      return true;
    });

    const cmp = SORTERS[sort] || SORTERS.title;
    out = [...out].sort(cmp);
    return out;
  }, [items, query, typeCat, genre, decade, minRating, sort, showRatingFilter]);

  function leftPage(updated) {
    return (
      (context === 'ratings' && !updated.is_rated) ||
      (context === 'watchlist' && !updated.in_watchlist)
    );
  }

  function handleChange(updated) {
    if (!updated) return;
    setItems((prev) => {
      if (leftPage(updated)) return prev.filter((it) => it.imdb_id !== updated.imdb_id);
      return prev.map((it) => (it.imdb_id === updated.imdb_id ? { ...it, ...updated } : it));
    });
  }

  function handleModalChange(updated) {
    handleChange(updated);
    if (!updated || leftPage(updated)) setSelected(null);
    else setSelected((prev) => (prev ? { ...prev, ...updated } : prev));
  }

  if (error) return <Message>Failed to load: {error}</Message>;
  if (!items) return <Message>Loading library…</Message>;

  return (
    <div>
      <FilterBar
        query={query}
        setQuery={setQuery}
        typeCat={typeCat}
        setTypeCat={setTypeCat}
        genre={genre}
        setGenre={setGenre}
        decade={decade}
        setDecade={setDecade}
        minRating={minRating}
        setMinRating={setMinRating}
        showRatingFilter={showRatingFilter}
        sort={sort}
        setSort={setSort}
        sortOptions={sortOptions}
        facets={facets}
        count={filtered.length}
        density={density}
        setDensity={setDensity}
      />

      {filtered.length === 0 ? (
        <Message>No titles match your filters.</Message>
      ) : (
        <div className={densityGridClass(density)}>
          {filtered.map((it) => (
            <TitleCard
              key={it.imdb_id}
              item={it}
              posterUrl={posterFor(it.imdb_id)}
              onChange={handleChange}
              onOpen={setSelected}
            />
          ))}
        </div>
      )}

      {selected && (
        <TitleModal
          item={selected}
          posterUrl={posterFor(selected.imdb_id)}
          onClose={() => setSelected(null)}
          onChange={handleModalChange}
        />
      )}
    </div>
  );
}

function Message({ children }) {
  return <div className="py-20 text-center text-gray-500">{children}</div>;
}

const num = (v) => (v == null ? -Infinity : v);
const str = (v) => (v || '').toLowerCase();

const SORTERS = {
  rated_desc: (a, b) => (b.rated_at || '').localeCompare(a.rated_at || ''),
  added_desc: (a, b) => (b.added_at || '').localeCompare(a.added_at || ''),
  user_desc: (a, b) => num(b.user_rating) - num(a.user_rating),
  tmdb_desc: (a, b) => num(b.tmdb_rating ?? b.imdb_rating) - num(a.tmdb_rating ?? a.imdb_rating),
  imdb_desc: (a, b) => num(b.imdb_rating) - num(a.imdb_rating),
  year_desc: (a, b) => num(b.year) - num(a.year),
  year_asc: (a, b) => num(a.year) - num(b.year),
  title: (a, b) => str(a.title).localeCompare(str(b.title)),
};
