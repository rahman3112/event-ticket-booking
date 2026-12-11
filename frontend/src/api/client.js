const BASE_URL = import.meta.env.VITE_API_URL ?? ''

let token = null
let unauthorizedHandler = null

export function setToken(value) {
  token = value
}

/** Register a callback for when the server rejects the current token (e.g. it expired). */
export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function messageFrom(body, status) {
  const detail = body?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length) {
    return detail
      .map(({ loc = [], msg }) => {
        const field = loc.filter((part) => part !== 'body' && part !== 'query').join('.')
        return field ? `${field}: ${msg}` : msg
      })
      .join('; ')
  }
  return `Request failed (${status})`
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Cannot reach the server. Is the backend running?', 0)
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (response.status === 401 && token && unauthorizedHandler) unauthorizedHandler()
  if (!response.ok) throw new ApiError(messageFrom(data, response.status), response.status)
  return data
}

function queryString(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, value)
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  register: (data) => request('/api/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: data }),
  me: () => request('/api/auth/me'),

  listEvents: () => request('/api/events'),
  searchEvents: (filters) => request(`/api/events/search${queryString(filters)}`),
  createEvent: (data) => request('/api/events', { method: 'POST', body: data }),
  updateEvent: (id, data) => request(`/api/events/${id}`, { method: 'PUT', body: data }),
  deleteEvent: (id) => request(`/api/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) => request(`/api/events/${id}/add-seats`, { method: 'POST', body: { seats } }),

  bookTickets: (id, tickets) => request(`/api/events/${id}/book`, { method: 'POST', body: { tickets } }),
  myBookings: () => request('/api/bookings/me'),
  cancelBooking: (id) => request(`/api/bookings/${id}/cancel`, { method: 'POST' }),
}
