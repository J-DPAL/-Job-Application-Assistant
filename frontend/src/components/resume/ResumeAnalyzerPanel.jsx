function ResumeAnalyzerPanel({ title, description }) {
  return (
    <section className="surface-card p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </section>
  )
}

export default ResumeAnalyzerPanel
