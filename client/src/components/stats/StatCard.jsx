export default function StatCard({ label, value, hint, accent = 'text-gray-100', icon }) {
  return (
    <div className="rounded-2xl border border-ink-700/60 bg-ink-850 px-4 py-3.5">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-gray-500">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`mt-1.5 text-2xl font-semibold ${accent}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-gray-500">{hint}</div>}
    </div>
  );
}
