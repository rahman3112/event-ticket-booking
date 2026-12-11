import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, api, onUnauthorized, setToken } from './client'

function mockFetch(status, body) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
  setToken(null)
  onUnauthorized(null)
})

describe('api client', () => {
  it('sends JSON and the bearer token', async () => {
    const fetchMock = mockFetch(201, { id: 1 })
    setToken('abc')

    await api.bookTickets(7, 2)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/events/7/book')
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer abc')
    expect(JSON.parse(options.body)).toEqual({ tickets: 2 })
  })

  it('builds search query strings and skips empty filters', async () => {
    const fetchMock = mockFetch(200, [])

    await api.searchEvents({ name: 'live', category: '', min_price: 100, venue: undefined })

    expect(fetchMock.mock.calls[0][0]).toBe('/api/events/search?name=live&min_price=100')
  })

  it('returns null for 204 responses', async () => {
    mockFetch(204, null)
    await expect(api.deleteEvent(3)).resolves.toBeNull()
  })

  it('raises ApiError with the server message', async () => {
    mockFetch(409, { detail: "Event code 'X' already exists" })

    const error = await api.createEvent({}).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(409)
    expect(error.message).toBe("Event code 'X' already exists")
  })

  it('turns validation error lists into a readable message', async () => {
    mockFetch(422, { detail: [{ loc: ['body', 'tickets'], msg: 'Input should be a valid integer' }] })

    const error = await api.bookTickets(1, 1.5).catch((e) => e)

    expect(error.message).toBe('tickets: Input should be a valid integer')
  })

  it('reports network failures clearly', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await api.listEvents().catch((e) => e)

    expect(error.message).toBe('Cannot reach the server. Is the backend running?')
  })

  it('notifies the app when a signed-in request is rejected as unauthorised', async () => {
    mockFetch(401, { detail: 'Invalid or expired token' })
    const handler = vi.fn()
    onUnauthorized(handler)
    setToken('expired')

    await api.myBookings().catch(() => {})

    expect(handler).toHaveBeenCalledOnce()
  })

  it('does not treat a failed login as an expired session', async () => {
    mockFetch(401, { detail: 'Invalid email or password' })
    const handler = vi.fn()
    onUnauthorized(handler)

    await api.login({ email: 'a@b.com', password: 'nope' }).catch(() => {})

    expect(handler).not.toHaveBeenCalled()
  })
})
