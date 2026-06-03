import { useState } from 'react';

const W = 720;
const H = 180;
const PAD = { top: 12, right: 12, bottom: 22, left: 28 };

export default function TimelineChart({ byMonth }) {
  const [hover, setHover] = useState(null);

  if (!byMonth?.length) {
    return <p className="py-6 text-center text-sm text-gray-600">No rating history yet.</p>;
  }

  const peak = Math.max(...byMonth.map((m) => m.count), 1);
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const n = byMonth.length;

  const x = (i) => PAD.left + (n === 1 ? innerW / 2 : (i / (n - 1)) * innerW);
  const y = (count) => PAD.top + innerH - (count / peak) * innerH;

  const points = byMonth.map((m, i) => `${x(i)},${y(m.count)}`).join(' ');
  const areaPath = `M ${x(0)},${PAD.top + innerH} L ${points
    .split(' ')
    .join(' L ')} L ${x(n - 1)},${PAD.top + innerH} Z`;

  const yearMarks = [];
  let lastYear = null;
  byMonth.forEach((m, i) => {
    const yr = m.month.slice(0, 4);
    if (yr !== lastYear) {
      yearMarks.push({ i, year: yr });
      lastYear = yr;
    }
  });

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="tlFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f5c451" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#f5c451" stopOpacity="0" />
          </linearGradient>
        </defs>

        {yearMarks.map((mk) => (
          <g key={mk.year}>
            <line
              x1={x(mk.i)}
              y1={PAD.top}
              x2={x(mk.i)}
              y2={PAD.top + innerH}
              className="stroke-ink-700"
              strokeWidth="1"
            />
            <text
              x={x(mk.i)}
              y={H - 6}
              textAnchor="middle"
              className="fill-gray-500"
              fontSize="11"
            >
              {mk.year}
            </text>
          </g>
        ))}

        <path d={areaPath} fill="url(#tlFill)" />
        <polyline
          points={points}
          fill="none"
          className="stroke-gold-400"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {byMonth.map((m, i) => (
          <g key={m.month}>
            <circle
              cx={x(i)}
              cy={y(m.count)}
              r={hover === i ? 3.5 : 0}
              className="fill-gold-400"
            />
            <rect
              x={x(i) - innerW / n / 2}
              y={PAD.top}
              width={Math.max(2, innerW / n)}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
      </svg>

      {hover != null && (
        <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-md bg-ink-950/95 px-2.5 py-1 text-xs text-gray-200 ring-1 ring-ink-700">
          <span className="font-semibold text-gold-400">{byMonth[hover].count}</span> rated ·{' '}
          {byMonth[hover].month}
        </div>
      )}
    </div>
  );
}
