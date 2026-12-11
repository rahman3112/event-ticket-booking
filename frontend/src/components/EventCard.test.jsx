import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventCard from './EventCard'
import { inHours, makeEvent } from '../test/factories'

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent({ seats_available: 12 })} onBook={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'Arijit Singh Live' })).toBeInTheDocument()
    expect(screen.getByText('GMC Balayogi Stadium, Hyderabad')).toBeInTheDocument()
    expect(screen.getByText('concert')).toBeInTheDocument()
    expect(screen.getByText('12 seats left')).toBeInTheDocument()
  })

  it('books the chosen number of tickets and shows the total', async () => {
    const onBook = vi.fn().mockResolvedValue()
    const event = makeEvent()
    render(<EventCard event={event} onBook={onBook} />)

    const quantity = screen.getByLabelText('Tickets')
    await userEvent.clear(quantity)
    await userEvent.type(quantity, '3')
    expect(screen.getByText('₹4,500.00')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Book' }))

    expect(onBook).toHaveBeenCalledWith(event, 3)
  })

  it('disables booking when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()
  })

  it('disables booking once the event has started', () => {
    render(<EventCard event={makeEvent({ starts_at: inHours(-1) })} onBook={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Event started' })).toBeDisabled()
  })

  it('does not allow more tickets than seats left', async () => {
    render(<EventCard event={makeEvent({ seats_available: 2 })} onBook={vi.fn()} />)

    const quantity = screen.getByLabelText('Tickets')
    await userEvent.clear(quantity)
    await userEvent.type(quantity, '5')

    expect(screen.getByRole('button', { name: 'Book' })).toBeDisabled()
    expect(screen.getByText('Only 2 seats left')).toBeInTheDocument()
  })

  it('shows admin actions only to admins', async () => {
    const handlers = { onEdit: vi.fn(), onDelete: vi.fn(), onAddSeats: vi.fn() }
    const event = makeEvent()
    const { rerender } = render(<EventCard event={event} onBook={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()

    rerender(<EventCard event={event} onBook={vi.fn()} isAdmin {...handlers} />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add seats' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(handlers.onEdit).toHaveBeenCalledWith(event)
    expect(handlers.onAddSeats).toHaveBeenCalledWith(event)
    expect(handlers.onDelete).toHaveBeenCalledWith(event)
  })
})
