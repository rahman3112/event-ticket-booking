let nextId = 1

export const inHours = (h) => new Date(Date.now() + h * 3600_000).toISOString()

export function makeEvent(overrides = {}) {
  const id = nextId++
  return {
    id,
    code: `EVT-${id}`,
    name: 'Arijit Singh Live',
    venue: 'GMC Balayogi Stadium, Hyderabad',
    category: 'concert',
    starts_at: inHours(72),
    ticket_price: '1500.00',
    seats_available: 20,
    ...overrides,
  }
}

export function makeBooking(overrides = {}) {
  return {
    id: nextId++,
    tickets: 2,
    total_price: '3000.00',
    status: 'confirmed',
    booked_at: inHours(-1),
    cancelled_at: null,
    event: makeEvent(),
    ...overrides,
  }
}
