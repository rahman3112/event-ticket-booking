const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
})

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']

export function formatPrice(value) {
  const amount = Number(value)
  return amount === 0 ? 'Free' : priceFormatter.format(amount)
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/** A `<input type="datetime-local">` value is local time; the API wants UTC. */
export function toIsoUtc(localValue) {
  return new Date(localValue).toISOString()
}

/** The reverse of toIsoUtc, for pre-filling the edit form. */
export function toLocalInput(iso) {
  const date = new Date(iso)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

const hasStarted = (event) => new Date(event.starts_at).getTime() <= Date.now()

export function bookingAvailability(event) {
  if (hasStarted(event)) return { canBook: false, reason: 'Event started' }
  if (event.seats_available < 1) return { canBook: false, reason: 'Sold out' }
  return { canBook: true, reason: null }
}

export function canCancel(booking) {
  return booking.status === 'confirmed' && !hasStarted(booking.event)
}
