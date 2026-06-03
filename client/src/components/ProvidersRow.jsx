import { useEffect, useState } from 'react';
import { discovery } from '../api/discovery.js';

export default function ProvidersRow({ imdbId }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (!imdbId) {
      setStatus('idle');
      setData(null);
      return;
    }
    let alive = true;
    setStatus('loading');
    discovery
      .providers(imdbId)
      .then((d) => {
        if (alive) {
          setData(d);
          setStatus('ready');
        }
      })
      .catch(() => alive && setStatus('error'));
    return () => {
      alive = false;
    };
  }, [imdbId]);

  if (status !== 'ready' || !data?.enabled) return null;

  const groups = [
    { label: 'Stream', items: data.flatrate },
    { label: 'Rent', items: data.rent },
    { label: 'Buy', items: data.buy },
  ].filter((g) => g.items && g.items.length);

  if (!groups.length) return null;

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          Where to watch{data.region ? ` · ${data.region}` : ''}
        </h3>
        {data.link && (
          <a
            href={data.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-gray-500 transition-colors hover:text-gold-400"
          >
            JustWatch ↗
          </a>
        )}
      </div>

      <div className="mt-2 space-y-2.5">
        {groups.map((g) => (
          <div key={g.label} className="flex items-center gap-2.5">
            <span className="w-12 shrink-0 text-[11px] uppercase tracking-wide text-gray-500">
              {g.label}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {g.items.map((p) => (
                <ProviderLogo key={p.provider_id} provider={p} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProviderLogo({ provider }) {
  const [ok, setOk] = useState(true);
  const src = provider.logo_url || (provider.logo_path ? `https://image.tmdb.org/t/p/w92${provider.logo_path}` : null);

  if (src && ok) {
    return (
      <img
        src={src}
        alt={provider.name}
        title={provider.name}
        loading="lazy"
        onError={() => setOk(false)}
        className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/10"
      />
    );
  }

  return (
    <span
      title={provider.name}
      className="flex h-8 items-center rounded-lg bg-white/10 px-2 text-[11px] text-gray-200 ring-1 ring-white/10"
    >
      {provider.name}
    </span>
  );
}
