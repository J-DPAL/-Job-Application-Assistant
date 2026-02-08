import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

const linkBase =
  'rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white/80 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200'
const linkActive = 'bg-white text-emerald-700 shadow-sm'

const links = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Applications', to: '/applications' },
  { label: 'Profile', to: '/profile' },
  { label: 'Autofill Agent', to: '/autofill' },
  { label: 'Resume Analyzer', to: '/analyze' },
  { label: 'Tailored Answers', to: '/answers' },
]

function Navbar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, logout } = useAuth()

  return (
    <nav className="flex flex-wrap items-center gap-2 rounded-full border border-white/60 bg-white/40 px-2 py-2 shadow-sm">
      {isAuthenticated ? (
        <>
          {links.map((link) => {
            const isActive = pathname === link.to
            return (
              <Link
                key={link.to}
                className={`${linkBase} ${isActive ? linkActive : ''}`}
                to={link.to}
              >
                {link.label}
              </Link>
            )
          })}
          <button
            className="rounded-full px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-white/80 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200"
            onClick={() => {
              logout()
              navigate('/login')
            }}
            type="button"
          >
            Log out
          </button>
        </>
      ) : (
        <Link className={linkBase} to="/login">
          Sign in
        </Link>
      )}
    </nav>
  )
}

export default Navbar
