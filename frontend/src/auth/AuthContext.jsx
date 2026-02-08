import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { post } from '../services/apiClient.js'

const AuthContext = createContext(null)

const STORAGE_TOKEN_KEY = 'auth_token'
const STORAGE_USER_ID_KEY = 'user_id'
const STORAGE_EMAIL_KEY = 'user_email'
const STORAGE_NAME_KEY = 'display_name'

const getStoredAuth = () => {
  const token = window.localStorage.getItem(STORAGE_TOKEN_KEY)
  const userId = window.localStorage.getItem(STORAGE_USER_ID_KEY)
  const email = window.localStorage.getItem(STORAGE_EMAIL_KEY)
  const displayName = window.localStorage.getItem(STORAGE_NAME_KEY)

  return {
    token: token || '',
    userId: userId ? Number(userId) : null,
    email: email || '',
    displayName: displayName || '',
  }
}

function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(getStoredAuth)

  const persistAuth = useCallback((nextState) => {
    if (nextState.token) {
      window.localStorage.setItem(STORAGE_TOKEN_KEY, nextState.token)
    } else {
      window.localStorage.removeItem(STORAGE_TOKEN_KEY)
    }

    if (nextState.userId) {
      window.localStorage.setItem(STORAGE_USER_ID_KEY, String(nextState.userId))
    } else {
      window.localStorage.removeItem(STORAGE_USER_ID_KEY)
    }

    if (nextState.email) {
      window.localStorage.setItem(STORAGE_EMAIL_KEY, nextState.email)
    } else {
      window.localStorage.removeItem(STORAGE_EMAIL_KEY)
    }

    if (nextState.displayName) {
      window.localStorage.setItem(STORAGE_NAME_KEY, nextState.displayName)
    } else {
      window.localStorage.removeItem(STORAGE_NAME_KEY)
    }

    setAuthState(nextState)
  }, [])

  const login = useCallback(
    async ({ email, password }) => {
      const response = await post('/api/auth/login', { email, password })
      const nextState = {
        token: response?.access_token || '',
        userId: response?.user_id || null,
        email: email || '',
        displayName: authState.displayName || '',
      }
      persistAuth(nextState)
      return response
    },
    [authState.displayName, persistAuth],
  )

  const register = useCallback(
    async ({ email, displayName, password }) => {
      await post('/api/auth/register', {
        email,
        display_name: displayName,
        password,
      })
      const response = await login({ email, password })
      persistAuth({
        token: response?.access_token || '',
        userId: response?.user_id || null,
        email: email || '',
        displayName: displayName || '',
      })
      return response
    },
    [login, persistAuth],
  )

  const logout = useCallback(() => {
    persistAuth({ token: '', userId: null, email: '', displayName: '' })
  }, [persistAuth])

  const value = useMemo(
    () => ({
      token: authState.token,
      userId: authState.userId,
      email: authState.email,
      displayName: authState.displayName,
      isAuthenticated: Boolean(authState.token),
      login,
      register,
      logout,
    }),
    [authState, login, logout, register],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export { AuthProvider, useAuth }
