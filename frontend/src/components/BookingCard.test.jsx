import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import BookingCard from './BookingCard'
import { inHours, makeBooking, makeEvent } from '../test/factories'

describe('BookingCard', () => {
  it('shows tickets, total and status', () => {
    render(<BookingCard booking={makeBooking({ tickets: 2, total_price: '3000.00' })} onCancel={vi.fn()} />)

    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByText('₹3,000.00')).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })

  it('lets the owner cancel an upcoming confirmed booking', async () => {
    const onCancel = vi.fn()
    const booking = makeBooking()
    render(<BookingCard booking={booking} onCancel={onCancel} />)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))

    expect(onCancel).toHaveBeenCalledWith(booking)
  })

  it('hides cancel for cancelled bookings', () => {
    render(<BookingCard booking={makeBooking({ status: 'cancelled' })} onCancel={vi.fn()} />)

    expect(screen.getByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('hides cancel once the event has started', () => {
    const booking = makeBooking({ event: makeEvent({ starts_at: inHours(-2) }) })
    render(<BookingCard booking={booking} onCancel={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })
})
