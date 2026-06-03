import { ratingColor } from '../../lib.js';

export default function Histogram({ distribution }) {
  const peak = Math.max(...distribution.map((d) => d.count), 1);

  const barColor = (rating) =>
    ({
      'text-emerald-400': 'bg-emerald-400',
      'text-gold-400': 'bg-gold-400',
      'text-orange-400': 'bg-orange-400',
      'text-red-400': 'bg-red-400',
    })[ratingColor(rating)] || 'bg-gold-400';

  return (
    <div className="flex items-end justify-between gap-1.5 sm:gap-2.5">
      {distribution.map((d) => {
        const pct = Math.max(2, Math.round((d.count / peak) * 100));
        return (
          <div key={d.rating} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[11px] tabular-nums text-gray-500">{d.count}</span>
            <div className="flex h-40 w-full items-end overflow-hidden rounded-md bg-ink-800">
              <div
                className={`w-full rounded-md ${barColor(d.rating)} transition-all`}
                style={{ height: `${pct}%` }}
                title={`${d.count} rated ${d.rating}`}
              />
            </div>
            <span className={`text-xs font-semibold tabular-nums ${ratingColor(d.rating)}`}>
              {d.rating}
            </span>
          </div>
        );
      })}
    </div>
  );
}
