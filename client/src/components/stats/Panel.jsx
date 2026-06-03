export default function Panel({ title, subtitle, right, children }) {
  return (
    <section className="rounded-2xl border border-ink-700/60 bg-ink-900 p-5">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl tracking-wide text-white">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-gray-500">{subtitle}</p>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
      {children}
    </section>
  );
}
