import { NavLink } from 'react-router-dom'

const linkBase =
  'rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:text-slate-900'
const linkActive = 'bg-slate-100 text-slate-900'

function Layout({ children }) {
  return (
    <div className="min-h-screen bg-gray-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <span className="text-lg font-semibold">Job Application Assistant</span>
          <nav className="flex items-center gap-2">
            <NavLink
              className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
              to="/dashboard"
            >
              Dashboard
            </NavLink>
            <NavLink
              className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
              to="/profile"
            >
              Profile
            </NavLink>
            <NavLink
              className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
              to="/analyze"
            >
              Analyze
            </NavLink>
            <NavLink
              className={({ isActive }) => `${linkBase} ${isActive ? linkActive : ''}`}
              to="/answers"
            >
              Answers
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  )
}

export default Layout
