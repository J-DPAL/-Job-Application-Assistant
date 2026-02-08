import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button.jsx'
import ErrorAlert from '../components/common/ErrorAlert.jsx'
import Input from '../components/common/Input.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import useApiRequest from '../services/useApiRequest.js'

function AuthPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, login, register } = useAuth()
  const request = useApiRequest()

  const [mode, setMode] = useState('login')
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    password: '',
  })

  const redirectTo = useMemo(() => {
    return location.state?.from?.pathname || '/dashboard'
  }, [location.state])

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleChange = (field) => (event) => {
    setFormData((current) => ({ ...current, [field]: event.target.value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    request.clearError()

    if (!formData.email || !formData.password) {
      request.setError('Email and password are required.')
      return
    }

    if (mode === 'register' && !formData.displayName) {
      request.setError('Display name is required.')
      return
    }

    try {
      if (mode === 'register') {
        await request.run(
          () =>
            register({
              email: formData.email,
              displayName: formData.displayName,
              password: formData.password,
            }),
          'Unable to register. Please try again.',
        )
      } else {
        await request.run(
          () =>
            login({
              email: formData.email,
              password: formData.password,
            }),
          'Unable to log in. Please try again.',
        )
      }
      navigate(redirectTo, { replace: true })
    } catch {
      return
    }
  }

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="space-y-1">
        <h1 className="section-title">
          {mode === 'register' ? 'Create account' : 'Welcome back'}
        </h1>
        <p className="text-sm text-muted">
          {mode === 'register'
            ? 'Sign up to save your profile and applications.'
            : 'Log in to continue your job search progress.'}
        </p>
      </div>

      <form className="surface-card space-y-4 p-6" onSubmit={handleSubmit}>
        {mode === 'register' ? (
          <Input
            label="Display name"
            placeholder="Jordan Lee"
            value={formData.displayName}
            onChange={handleChange('displayName')}
          />
        ) : null}
        <Input
          label="Email"
          placeholder="you@example.com"
          type="email"
          value={formData.email}
          onChange={handleChange('email')}
        />
        <Input
          label="Password"
          placeholder="Enter your password"
          type="password"
          value={formData.password}
          onChange={handleChange('password')}
        />
        <Button type="submit" isLoading={request.isLoading} disabled={request.isLoading}>
          {request.isLoading
            ? mode === 'register'
              ? 'Creating account'
              : 'Signing in'
            : mode === 'register'
              ? 'Create account'
              : 'Sign in'}
        </Button>
        <ErrorAlert message={request.error} />
      </form>

      <div className="text-center text-sm text-slate-600">
        {mode === 'register' ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          className="font-semibold text-emerald-700 hover:text-emerald-600"
          onClick={() => setMode(mode === 'register' ? 'login' : 'register')}
          type="button"
        >
          {mode === 'register' ? 'Sign in' : 'Create one'}
        </button>
      </div>
    </div>
  )
}

export default AuthPage
