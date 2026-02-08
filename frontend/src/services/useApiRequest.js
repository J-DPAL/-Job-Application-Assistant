import { useCallback, useState } from 'react'

const resolveErrorMessage = (error, fallback) => {
  if (!error) return fallback

  const payload = error.payload
  if (payload?.error?.message) {
    return payload.error.message
  }
  if (payload?.error && typeof payload.error === 'string') {
    return payload.error
  }
  if (payload?.message) {
    return payload.message
  }

  return fallback
}

function useApiRequest({ initialLoading = false } = {}) {
  const [isLoading, setIsLoading] = useState(initialLoading)
  const [error, setError] = useState('')

  const clearError = useCallback(() => {
    setError('')
  }, [])

  const run = useCallback(async (requestFn, message) => {
    setIsLoading(true)
    setError('')

    try {
      return await requestFn()
    } catch (err) {
      const friendlyMessage = resolveErrorMessage(
        err,
        message || 'Something went wrong. Please try again in a moment.',
      )
      setError(friendlyMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  return { isLoading, error, run, clearError, setError }
}

export default useApiRequest
