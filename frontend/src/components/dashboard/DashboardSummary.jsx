function DashboardSummary({ total, interviews, offers }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-slate-900">Dashboard</h2>
      <div className="mt-4 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Applications</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{total}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Interviews</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{interviews}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Offers</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{offers}</p>
        </div>
      </div>
    </section>
  )
}

export default DashboardSummary
