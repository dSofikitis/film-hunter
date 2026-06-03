import { useEffect, useState } from 'react';
import { statsApi } from '../api/stats.js';
import { formatRuntime } from '../lib.js';
import { posterFor, posterForTmdb } from '../api.js';
import TitleModal from '../components/TitleModal.jsx';
import StatCard from '../components/stats/StatCard.jsx';
import Panel from '../components/stats/Panel.jsx';
import BarList from '../components/stats/BarList.jsx';
import Histogram from '../components/stats/Histogram.jsx';
import TimelineChart from '../components/stats/TimelineChart.jsx';
import ControversialCard from '../components/stats/ControversialCard.jsx';

const IconChart = (p) => (
  <Svg {...p}>
    <path d="M4 20V4M4 20h16" />
    <path d="M8 20v-6M13 20V8M18 20v-9" />
  </Svg>
);
const IconClock = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
);
const IconStar = (p) => (
  <Svg {...p}>
    <path d="M12 3.5l2.6 5.3 5.9.86-4.25 4.14 1 5.86L12 17.1l-5.25 2.76 1-5.86L3.5 9.66l5.9-.86z" />
  </Svg>
);
const IconScale = (p) => (
  <Svg {...p}>
    <path d="M12 3v18M7 7h10M6 7l-2.5 6a3 3 0 0 0 5 0L6 7zM18 7l-2.5 6a3 3 0 0 0 5 0L18 7z" />
  </Svg>
);
function Svg({ className = 'h-4 w-4', children }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function posterUrlFor(item) {
  if (item?.imdb_id?.startsWith('tt')) return posterFor(item.imdb_id);
  if (item?.tmdb_id) return posterForTmdb(item.tmdb_id);
  if (item?.imdb_id) return posterFor(item.imdb_id);
  return null;
}

export default function Stats() {
  const [data, setData] = useState({ status: 'loading' });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([
      statsApi.summary(),
      statsApi.genres(),
      statsApi.decades(),
      statsApi.directors(15),
      statsApi.controversial(10),
      statsApi.timeline(),
    ])
      .then(([summary, genres, decades, directors, controversial, timeline]) => {
        if (!alive) return;
        setData({
          status: 'ready',
          summary,
          genres: genres.genres,
          decades: decades.decades,
          directors: directors.directors,
          controversial,
          timeline,
        });
      })
      .catch((e) => alive && setData({ status: 'error', error: e.message }));
    return () => {
      alive = false;
    };
  }, []);

  if (data.status === 'loading') {
    return <div className="py-20 text-center text-gray-500">Crunching your library…</div>;
  }
  if (data.status === 'error') {
    return (
      <div className="py-20 text-center text-gray-500">Failed to load stats: {data.error}</div>
    );
  }

  const { summary, genres, decades, directors, controversial, timeline } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-4xl tracking-wide text-white">Insights</h1>
        <p className="mt-1 text-sm text-gray-500">
          Statistics from your local library
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Rated"
          value={summary.totalRated.toLocaleString()}
          hint={`${summary.totalWatchlist.toLocaleString()} on watchlist`}
          icon={<IconStar className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Time watched"
          value={`${Math.round(summary.hoursWatched).toLocaleString()}h`}
          hint={`${Math.round(summary.hoursWatched / 24).toLocaleString()} days`}
          accent="text-gold-400"
          icon={<IconClock className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Avg rating"
          value={summary.avgRating ?? '—'}
          hint={`median ${summary.medianRating ?? '—'}`}
          icon={<IconStar className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="vs the crowd"
          value={summary.avgDelta != null ? `${summary.avgDelta > 0 ? '+' : ''}${summary.avgDelta}` : '—'}
          hint={summary.deltaLabel || 'no public ratings'}
          accent={summary.avgDelta != null && summary.avgDelta < 0 ? 'text-red-400' : 'text-emerald-400'}
          icon={<IconScale className="h-3.5 w-3.5" />}
        />
        <StatCard
          label="Library mix"
          value={`${summary.typeSplit.movie}/${summary.typeSplit.tv}`}
          hint={`movies / TV · ${summary.typeSplit.other} other`}
          icon={<IconChart className="h-3.5 w-3.5" />}
        />
      </div>

      <Panel
        title="How you rate"
        subtitle={`Distribution across all ${summary.totalRated.toLocaleString()} ratings`}
      >
        <Histogram distribution={summary.distribution} />
      </Panel>

      <Panel title="Rating activity" subtitle="Titles you logged each month">
        <TimelineChart byMonth={timeline.byMonth} />
        <div className="mt-4 flex flex-wrap gap-2">
          {timeline.byYear.map((y) => (
            <span
              key={y.year}
              className="rounded-full bg-ink-800 px-2.5 py-1 text-xs text-gray-400 ring-1 ring-ink-700"
            >
              {y.year} · <span className="font-semibold text-gold-400">{y.count}</span>
            </span>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Genres" subtitle="Most-rated, with your average score">
          <BarList
            rows={genres.slice(0, 12).map((g) => ({
              key: g.genre,
              label: g.genre,
              value: g.count,
              meta: g.avgRating != null ? `★${g.avgRating}` : '',
            }))}
          />
        </Panel>

        <Panel title="Decades" subtitle="When the films you watch were made">
          <BarList
            rows={decades
              .filter((d) => d.decade != null)
              .map((d) => ({
                key: d.decade,
                label: `${d.decade}s`,
                value: d.count,
                meta: d.avgRating != null ? `★${d.avgRating}` : '',
                accent: 'bg-sky-500/80',
              }))}
          />
        </Panel>
      </div>

      <Panel
        title="Director affinity"
        subtitle="Directors you've watched most (2+ titles), with your average"
      >
        <BarList
          rows={directors.map((d) => ({
            key: d.director,
            label: d.director,
            value: d.count,
            meta: d.avgRating != null ? `★${d.avgRating}` : '',
            accent: 'bg-emerald-500/80',
          }))}
          valueClass="text-gray-300"
        />
      </Panel>

      <Panel
        title="Against the grain"
        subtitle={`Biggest gaps vs the IMDb crowd (${controversial.minVotes.toLocaleString()}+ votes)`}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-400">
              You rated far below the crowd
            </h3>
            <div className="space-y-2">
              {controversial.below.map((it) => (
                <ControversialCard key={it.imdb_id} item={it} onOpen={setSelected} />
              ))}
              {!controversial.below.length && (
                <p className="text-sm text-gray-600">Nothing notable.</p>
              )}
            </div>
          </div>
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-emerald-400">
              You rated far above the crowd
            </h3>
            <div className="space-y-2">
              {controversial.above.map((it) => (
                <ControversialCard key={it.imdb_id} item={it} onOpen={setSelected} />
              ))}
              {!controversial.above.length && (
                <p className="text-sm text-gray-600">Nothing notable.</p>
              )}
            </div>
          </div>
        </div>
      </Panel>

      <YearInReview years={timeline.byYear} onOpen={setSelected} />

      {selected && (
        <TitleModal
          item={selected}
          posterUrl={posterUrlFor(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function YearInReview({ years, onOpen }) {
  const options = years.map((y) => y.year);
  const [year, setYear] = useState(options.length ? options[options.length - 1] : null);
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (year == null) return;
    let alive = true;
    setLoading(true);
    statsApi
      .yearReview(year)
      .then((r) => alive && setReview(r))
      .catch(() => alive && setReview(null))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [year]);

  if (!options.length) return null;

  return (
    <Panel
      title="Year in review"
      subtitle="Your rating year at a glance"
      right={
        <select
          value={year ?? ''}
          onChange={(e) => setYear(Number(e.target.value))}
          className="cursor-pointer rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-sm text-gray-200 outline-none focus:border-gold-500"
        >
          {options.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      }
    >
      {loading && !review ? (
        <p className="py-6 text-center text-sm text-gray-600">Loading…</p>
      ) : !review || !review.count ? (
        <p className="py-6 text-center text-sm text-gray-600">No ratings logged in {year}.</p>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Rated" value={review.count.toLocaleString()} />
            <StatCard
              label="Time"
              value={formatRuntime(review.minutesWatched) || '—'}
              accent="text-gold-400"
            />
            <StatCard label="Avg" value={review.avgRating ?? '—'} />
            <StatCard
              label="Top genre"
              value={review.topGenre?.genre || '—'}
              hint={review.topGenre ? `${review.topGenre.count} titles` : ''}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {review.topDirector && (
              <div className="rounded-xl border border-ink-700/60 bg-ink-850 px-4 py-3">
                <div className="text-xs uppercase tracking-wider text-gray-500">Most-watched director</div>
                <div className="mt-1 text-base font-semibold text-gray-100">
                  {review.topDirector.director}
                </div>
                <div className="text-xs text-gray-500">{review.topDirector.count} titles</div>
              </div>
            )}
            {review.mostControversial && (
              <div className="rounded-xl border border-ink-700/60 bg-ink-850 px-4 py-3">
                <div className="text-xs uppercase tracking-wider text-gray-500">Most against the grain</div>
                <div className="mt-1 line-clamp-1 text-base font-semibold text-gray-100">
                  {review.mostControversial.title}
                </div>
                <div className="text-xs text-gray-500">
                  ★ {review.mostControversial.user_rating} vs IMDb{' '}
                  {Number(review.mostControversial.imdb_rating).toFixed(1)} (
                  {review.mostControversial.delta > 0 ? '+' : ''}
                  {review.mostControversial.delta})
                </div>
              </div>
            )}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-emerald-400">Top picks</h3>
              <div className="space-y-2">
                {review.top.map((it) => (
                  <YearRow key={it.imdb_id} item={it} onOpen={onOpen} />
                ))}
              </div>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-red-400">Lowest picks</h3>
              <div className="space-y-2">
                {review.bottom.map((it) => (
                  <YearRow key={it.imdb_id} item={it} onOpen={onOpen} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

function YearRow({ item, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen?.(item)}
      className="flex w-full items-center gap-3 rounded-lg border border-ink-700/60 bg-ink-850 px-3 py-2 text-left transition-colors hover:border-gold-500/60"
    >
      <span className="w-9 shrink-0 text-center text-sm font-bold text-gold-400">
        ★{item.user_rating}
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-1 text-sm text-gray-100">{item.title}</span>
        <span className="text-xs text-gray-500">{item.year || '—'}</span>
      </span>
    </button>
  );
}
