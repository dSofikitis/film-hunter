import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'filmhunter:';
const EVENT = 'filmhunter:prefs';

export const PREF_KEYS = {
  hideWatchlistInDiscover: 'discover:hideWatchlist',
  hideWatchedInDiscover: 'discover:hideWatched',
  hideForYou: 'nav:hideForYou',
  hideStats: 'nav:hideStats',
};

function read(key, fallback) {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export default function usePrefs(key, defaultValue) {
  const [value, setValue] = useState(() => read(key, defaultValue));

  useEffect(() => {
    setValue(read(key, defaultValue));
    const onChange = (e) => {
      if (e.type === 'storage') {
        if (e.key && e.key !== PREFIX + key) return;
      } else if (e.detail?.key && e.detail.key !== key) {
        return;
      }
      setValue(read(key, defaultValue));
    };
    window.addEventListener(EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };

  }, [key]);

  const set = useCallback(
    (next) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          window.localStorage.setItem(PREFIX + key, JSON.stringify(resolved));
          window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
        } catch {

        }
        return resolved;
      });
    },
    [key]
  );

  return [value, set];
}

export const DENSITIES = ['comfortable', 'compact'];

export function densityGridClass(density) {
  return density === 'compact'
    ? 'grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10'
    : 'grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';
}

export function nextDensity(density) {
  return density === 'compact' ? 'comfortable' : 'compact';
}

export function useDensity(key = 'library:density') {
  const [density, setDensity] = usePrefs(key, 'comfortable');
  const toggle = useCallback(() => setDensity((d) => nextDensity(d)), [setDensity]);
  return { density, setDensity, toggle, gridClass: densityGridClass(density) };
}
