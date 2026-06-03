const selectCls =
  'rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5 text-sm text-gray-200 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500/40';

function Select({ value, onChange, children, label }) {
  return (
    <label className="flex items-center gap-1.5 text-xs text-gray-500">
      <span className="hidden sm:inline">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>
        {children}
      </select>
    </label>
  );
}

export default function FilterBar({
  query,
  setQuery,
  typeCat,
  setTypeCat,
  genre,
  setGenre,
  decade,
  setDecade,
  minRating,
  setMinRating,
  showRatingFilter,
  sort,
  setSort,
  sortOptions,
  facets,
  count,
  density,
  setDensity,
}) {
  return (
    <div className="sticky top-0 z-10 -mx-4 mb-6 border-b border-ink-700/60 bg-ink-950/85 px-4 py-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search title…"
          className="min-w-[180px] flex-1 rounded-md border border-ink-700 bg-ink-850 px-3 py-1.5 text-sm text-gray-100 placeholder-gray-500 outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500/40"
        />

        <Select label="Type" value={typeCat} onChange={setTypeCat}>
          <option value="all">All types</option>
          <option value="movie">Movies</option>
          <option value="tv">TV</option>
          <option value="other">Other</option>
        </Select>

        <Select label="Genre" value={genre} onChange={setGenre}>
          <option value="">All genres</option>
          {facets?.genres?.map((g) => (
            <option key={g.genre} value={g.genre}>
              {g.genre} ({g.c})
            </option>
          ))}
        </Select>

        <Select label="Decade" value={decade} onChange={setDecade}>
          <option value="">All decades</option>
          {facets?.decades?.map((d) => (
            <option key={d.decade} value={d.decade}>
              {d.decade}s ({d.c})
            </option>
          ))}
        </Select>

        {showRatingFilter && (
          <Select label="Min ★" value={minRating} onChange={setMinRating}>
            <option value="0">Any rating</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
              <option key={r} value={r}>
                {r}+
              </option>
            ))}
          </Select>
        )}

        <Select label="Sort" value={sort} onChange={setSort}>
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>

        {setDensity && (
          <button
            type="button"
            onClick={() => setDensity(density === 'compact' ? 'comfortable' : 'compact')}
            title={density === 'compact' ? 'Comfortable grid' : 'Compact grid'}
            className="ml-auto rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5 text-sm text-gray-300 outline-none transition-colors hover:border-gold-500 hover:text-gold-400"
          >
            {density === 'compact' ? 'Comfortable' : 'Compact'}
          </button>
        )}

        <span
          className={`whitespace-nowrap text-xs text-gray-500 ${setDensity ? '' : 'ml-auto'}`}
        >
          {count} titles
        </span>
      </div>
    </div>
  );
}
