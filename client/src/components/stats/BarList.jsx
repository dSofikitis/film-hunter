export default function BarList({ rows, max, formatValue, valueClass = 'text-gray-300' }) {
  if (!rows?.length) {
    return <p className="py-6 text-center text-sm text-gray-600">No data yet.</p>;
  }
  const peak = max ?? Math.max(...rows.map((r) => r.value || 0), 1);

  return (
    <div className="space-y-2">
      {rows.map((row) => {
        const pct = Math.max(2, Math.round(((row.value || 0) / peak) * 100));
        return (
          <div key={row.key ?? row.label} className="flex items-center gap-3">
            <div className="w-28 shrink-0 truncate text-sm text-gray-300" title={row.label}>
              {row.label}
            </div>
            <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-ink-800 ring-1 ring-inset ring-ink-700/50">
              <div
                className={`h-full rounded-md ${row.accent || 'bg-gold-500'}`}
                style={{ width: `${pct}%`, minWidth: '6px' }}
              />
            </div>
            <div className="flex w-24 shrink-0 items-center justify-end gap-2 text-right">
              <span className={`text-sm tabular-nums ${valueClass}`}>
                {formatValue ? formatValue(row.value) : row.value}
              </span>
              {row.meta != null && (
                <span className="text-xs tabular-nums text-gray-500">{row.meta}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
