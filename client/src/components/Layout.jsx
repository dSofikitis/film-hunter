import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { api, LIBRARY_CHANGED } from '../api.js';
import CommandPalette from './CommandPalette.jsx';
import usePrefs, { PREF_KEYS } from '../hooks/usePrefs.js';
import {
  IconSparkles,
  IconCalendar,
  IconStar,
  IconBookmark,
  IconSettings,
  IconChart,
  IconSearch,
  IconHeart,
} from './icons.jsx';

const TABS = [
  { to: '/', label: 'New Releases', end: true, Icon: IconSparkles },
  { to: '/upcoming', label: 'Upcoming', Icon: IconCalendar },
  { to: '/for-you', label: 'For You', Icon: IconHeart, prefHide: PREF_KEYS.hideForYou },
  { to: '/search', label: 'Search', Icon: IconSearch },
  { to: '/ratings', label: 'Ratings', Icon: IconStar },
  { to: '/watchlist', label: 'Watchlist', Icon: IconBookmark },
  { to: '/stats', label: 'Stats', Icon: IconChart, prefHide: PREF_KEYS.hideStats },
  { to: '/settings', label: 'Settings', Icon: IconSettings },
];

function tabClass({ isActive }) {
  return [
    'relative flex shrink-0 items-center gap-1.5 px-2.5 py-2 text-sm font-medium transition-colors',
    isActive ? 'text-gold-400' : 'text-gray-400 hover:text-gray-200',
  ].join(' ');
}

export default function Layout({ children }) {
  const [status, setStatus] = useState(null);
  const [hideForYou] = usePrefs(PREF_KEYS.hideForYou, false);
  const [hideStats] = usePrefs(PREF_KEYS.hideStats, false);

  useEffect(() => {
    let alive = true;
    let debounce;
    const refresh = () => api.status().then((s) => alive && setStatus(s)).catch(() => {});
    const onChange = () => {
      clearTimeout(debounce);
      debounce = setTimeout(refresh, 250);
    };
    refresh();
    window.addEventListener(LIBRARY_CHANGED, onChange);
    window.addEventListener('focus', refresh);
    const interval = setInterval(refresh, 30000);
    return () => {
      alive = false;
      clearTimeout(debounce);
      clearInterval(interval);
      window.removeEventListener(LIBRARY_CHANGED, onChange);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const hidden = { [PREF_KEYS.hideForYou]: hideForYou, [PREF_KEYS.hideStats]: hideStats };
  const tabs = TABS.filter((t) => !t.prefHide || !hidden[t.prefHide]);

  return (
    <div className="mx-auto max-w-[1600px]">
      <header className="sticky top-0 z-20 border-b border-ink-700/60 bg-ink-950/90 backdrop-blur">
        <div className="flex items-center gap-4 px-4 pt-3 pb-1.5">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl tracking-wider text-gold-400">FILM HUNTER</span>
            <span className="hidden text-xs text-gray-500 sm:inline">your local film library</span>
          </div>

          {status && (
            <div className="ml-auto hidden items-center gap-3 text-xs text-gray-500 sm:flex">
              <span>{status.ratings.toLocaleString()} rated</span>
              <span className="text-ink-600">·</span>
              <span>{status.watchlist.toLocaleString()} to watch</span>
              {!status.tmdb && (
                <>
                  <span className="text-ink-600">·</span>
                  <span className="text-orange-400/80" title="Add a TMDB key to .env for posters">
                    no TMDB key
                  </span>
                </>
              )}
              {status.tmdb && status.enriched < status.titles && (
                <>
                  <span className="text-ink-600">·</span>
                  <span title="Run Repair library in Settings to backfill posters">
                    {status.enriched.toLocaleString()}/{status.titles.toLocaleString()} enriched
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <nav className="flex items-center gap-0.5 overflow-x-auto px-3 pb-1 sm:gap-1">
          {tabs.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className={tabClass} title={t.label}>
              {({ isActive }) => (
                <>
                  <t.Icon className="h-[18px] w-[18px]" />
                  <span className="hidden lg:inline">{t.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-1.5 -bottom-px h-0.5 rounded bg-gold-400" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="px-4 py-6">{children}</main>

      <CommandPalette />
    </div>
  );
}
