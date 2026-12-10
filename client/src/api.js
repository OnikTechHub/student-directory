// Thin wrapper around the JSON API served by the Django backend.
// In development Vite proxies /api to http://127.0.0.1:8000, so the default
// base URL works for both `npm run dev` and a production build served
// alongside the API. Set VITE_API_BASE_URL to point somewhere else.

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '')

// The token is owned by the auth provider; requests pick it up from here.
let authToken = null
let unauthorizedHandler = null

export function setAuthToken(token) {
  authToken = token
}

/** Called when the API rejects the stored token, so the session can be cleared. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }

  // DRF returns { field: ["message", ...] } for validation problems.
  get fieldErrors() {
    if (!this.data || typeof this.data !== 'object') return {}
    return this.data
  }

  get isValidationError() {
    return this.status === 400
  }
}

function messageFrom(data, status) {
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail
    if (Array.isArray(data.non_field_errors) && data.non_field_errors.length > 0) {
      return data.non_field_errors.join(' ')
    }
  }
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 404) return 'That record does not exist any more.'
  return `Request failed with status ${status}`
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(auth && authToken ? { Authorization: `Token ${authToken}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'Cannot reach the API. Is the Django server running?',
      0,
      null,
    )
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    if (response.status === 401 && auth) unauthorizedHandler?.()
    throw new ApiError(messageFrom(data, response.status), response.status, data)
  }

  return data
}

function withQuery(path, params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  }
  const query = search.toString()
  return query ? `${path}?${query}` : path
}

export const authApi = {
  login: (payload) =>
    request('/auth/login/', { method: 'POST', body: payload, auth: false }),
  register: (payload) =>
    request('/auth/register/', { method: 'POST', body: payload, auth: false }),
  logout: () => request('/auth/logout/', { method: 'POST' }),
  me: () => request('/auth/me/'),
}

export const studentsApi = {
  list: (params) => request(withQuery('/students/', params)),
  get: (id) => request(`/students/${id}/`),
  create: (payload) => request('/students/', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/students/${id}/`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/students/${id}/`, { method: 'DELETE' }),
}

export const coursesApi = {
  list: (params) => request(withQuery('/courses/', params)),
  get: (id) => request(`/courses/${id}/`),
  create: (payload) => request('/courses/', { method: 'POST', body: payload }),
  update: (id, payload) =>
    request(`/courses/${id}/`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/courses/${id}/`, { method: 'DELETE' }),
}

// Formats a "2026-12-01" value without shifting it across time zones.
export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Turns a DRF error payload into a plain { field: "message" } map.
export function fieldErrorMessages(error) {
  if (!error?.data) return {}
  const messages = {}
  for (const [field, value] of Object.entries(error.data)) {
    if (Array.isArray(value)) messages[field] = value.join(' ')
    else if (typeof value === 'string') messages[field] = value
  }
  return messages
}
