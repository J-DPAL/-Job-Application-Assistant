function ProfileCard({ name, title, location }) {
  return (
    <section className="surface-card p-6">
      <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
      {name ? <p className="mt-2 text-sm text-slate-600">{name}</p> : null}
      {title || location ? (
        <p className="text-sm text-slate-500">
          {[title, location].filter(Boolean).join(' · ')}
        </p>
      ) : null}
    </section>
  )
}

export default ProfileCard
