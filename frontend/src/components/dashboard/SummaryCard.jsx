function SummaryCard({ label, value, icon, highlight }) {
  const displayValue = value ?? 0

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wide text-slate-400">{label}</p>
        {icon ? <span className="text-lg text-slate-400">{icon}</span> : null}
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-900">{displayValue}</p>
      {highlight ? <p className="mt-1 text-xs text-emerald-600">{highlight}</p> : null}
    </div>
  )
}

export default SummaryCard
