import Navbar from './Navbar.jsx'

function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="glass-bar">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              AI
            </span>
            <div>
              <p className="text-lg font-semibold text-slate-900">
                Job Application Assistant
              </p>
              <p className="text-xs text-slate-500">
                AI copilots for faster job searches
              </p>
            </div>
          </div>
          <Navbar />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6">
        <div className="fade-up">{children}</div>
      </main>
    </div>
  )
}

export default Layout
