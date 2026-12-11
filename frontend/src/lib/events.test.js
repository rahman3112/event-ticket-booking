import { describe, expect, it } from 'vitest'
import { bookingAvailability, canCancel, formatDateTime, formatPrice, toIsoUtc } from './events'

const inHours = (h) => new Date(Date.now() + h * 3600_000).toISOString()

describe('formatPrice', () => {
  it('formats rupees with Indian grouping', () => {
    expect(formatPrice('125000.50')).toBe('₹1,25,000.50')
  })
  it('shows Free for a zero price', () => {
    expect(formatPrice('0.00')).toBe('Free')
  })
})

describe('formatDateTime', () => {
  it('returns a readable local date and time', () => {
    const text = formatDateTime('2027-01-15T13:30:00+00:00')
    expect(text).toMatch(/2027/)
    expect(text).toMatch(/Jan/)
  })
})

describe('toIsoUtc', () => {
  it('turns a datetime-local value into an ISO string with a UTC offset', () => {
    const local = '2027-03-01T18:00'
    expect(toIsoUtc(local)).toBe(new Date(local).toISOString())
  })
})

describe('bookingAvailability', () => {
  it('is open for a future event with seats', () => {
    expect(bookingAvailability({ starts_at: inHours(5), seats_available: 10 }))
      .toEqual({ canBook: true, reason: null })
  })
  it('is sold out when no seats remain', () => {
    expect(bookingAvailability({ starts_at: inHours(5), seats_available: 0 }))
      .toEqual({ canBook: false, reason: 'Sold out' })
  })
  it('is closed once the event has started', () => {
    expect(bookingAvailability({ starts_at: inHours(-1), seats_available: 10 }))
      .toEqual({ canBook: false, reason: 'Event started' })
  })
})

describe('canCancel', () => {
  it('allows cancelling a confirmed booking for a future event', () => {
    expect(canCancel({ status: 'confirmed', event: { starts_at: inHours(3) } })).toBe(true)
  })
  it('does not allow cancelling twice', () => {
    expect(canCancel({ status: 'cancelled', event: { starts_at: inHours(3) } })).toBe(false)
  })
  it('does not allow cancelling after the event starts', () => {
    expect(canCancel({ status: 'confirmed', event: { starts_at: inHours(-3) } })).toBe(false)
  })
})
