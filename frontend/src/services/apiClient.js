const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'

const buildUrl = (path) => {
  if (!path) return baseUrl
  return path.startsWith('http') ? path : `${baseUrl}${path}`
}

const parseResponse = async (response) => {
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return response.json()
  }
  const text = await response.text()
  return text ? { message: text } : null
}

const request = async (path, options = {}) => {
  const url = buildUrl(path)
  const headers = new Headers(options.headers || {})
  const body = options.body
  const token = window.localStorage.getItem('auth_token')

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  if (body && !(body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(url, { ...options, headers })
  const payload = await parseResponse(response)

  if (!response.ok) {
    console.error('API request failed', {
      url,
      status: response.status,
      payload,
    })
    const error = new Error('API request failed')
    error.status = response.status
    error.payload = payload
    throw error
  }

  return payload
}

const get = (path) => request(path, { method: 'GET' })
const post = (path, data) =>
  request(path, {
    method: 'POST',
    body: data instanceof FormData ? data : JSON.stringify(data),
  })
const put = (path, data) =>
  request(path, {
    method: 'PUT',
    body: data instanceof FormData ? data : JSON.stringify(data),
  })
const patch = (path, data) =>
  request(path, {
    method: 'PATCH',
    body: data instanceof FormData ? data : JSON.stringify(data),
  })
const del = (path) => request(path, { method: 'DELETE' })

export { del, get, patch, post, put, request }
