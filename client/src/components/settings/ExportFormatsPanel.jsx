import { adminApi } from '../../api/admin.js';
import { IconDownload, IconFile, IconStar, IconBookmark } from '../icons.jsx';

function IconFilm(p) {
  return (
    <svg className={p.className || 'h-4 w-4'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 4v16M17 4v16M3 9h4M3 14h4M17 9h4M17 14h4" />
    </svg>
  );
}

const FORMATS = [
  {
    title: 'JSON dump',
    hint: 'Full library as titles, ratings, and watchlist arrays',
    href: adminApi.exportJsonUrl,
    Icon: IconFile,
  },
  {
    title: 'Ratings CSV',
    hint: 'IMDb-shaped ratings export (re-importable here)',
    href: adminApi.exportRatingsCsvUrl,
    Icon: IconStar,
  },
  {
    title: 'Watchlist CSV',
    hint: 'IMDb-shaped watchlist export (re-importable here)',
    href: adminApi.exportWatchlistCsvUrl,
    Icon: IconBookmark,
  },
  {
    title: 'Letterboxd CSV',
    hint: 'Ratings on the 0.5–5 scale for import into Letterboxd',
    href: adminApi.exportLetterboxdCsvUrl,
    Icon: IconFilm,
  },
];

export default function ExportFormatsPanel() {
  return (
    <div className="mt-8">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">More export formats</h2>
      <div className="space-y-3">
        {FORMATS.map((f) => (
          <div
            key={f.title}
            className="flex items-center gap-3 rounded-2xl border border-ink-700 bg-ink-850 p-3.5"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-800 text-gold-400 ring-1 ring-ink-700">
              <f.Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-100">{f.title}</p>
              <p className="truncate text-xs text-gray-500">{f.hint}</p>
            </div>
            <a
              href={f.href}
              className="flex items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-800 px-2.5 py-1.5 text-sm text-gray-300 transition-colors hover:border-gold-500 hover:text-gold-400"
            >
              <IconDownload className="h-4 w-4" />
              <span className="hidden lg:inline">Download</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
