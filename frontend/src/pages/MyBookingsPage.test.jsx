import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import MyBookingsPage from './MyBookingsPage'
import { api } from '../api/client'
import { makeBooking } from '../test/factories'

const renderPage = () => render(<MemoryRouter><MyBookingsPage /></MemoryRouter>)

beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true))
afterEach(() => vi.restoreAllMocks())

describe('MyBookingsPage', () => {
  it('shows a friendly empty state', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue([])
    renderPage()
    expect(await screen.findByText(/no bookings yet/)).toBeInTheDocument()
  })

  it('summarises active and cancelled bookings', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue([makeBooking(), makeBooking({ status: 'cancelled' })])
    renderPage()
    expect(await screen.findByText('1 active · 1 cancelled')).toBeInTheDocument()
  })

  it('cancels a booking and refreshes the list', async () => {
    const booking = makeBooking()
    vi.spyOn(api, 'myBookings')
      .mockResolvedValueOnce([booking])
      .mockResolvedValueOnce([{ ...booking, status: 'cancelled' }])
    const cancel = vi.spyOn(api, 'cancelBooking').mockResolvedValue({})
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))

    expect(cancel).toHaveBeenCalledWith(booking.id)
    expect(await screen.findByText('Booking cancelled and seats released')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('keeps the booking when the user changes their mind', async () => {
    window.confirm.mockReturnValue(false)
    vi.spyOn(api, 'myBookings').mockResolvedValue([makeBooking()])
    const cancel = vi.spyOn(api, 'cancelBooking')
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))

    expect(cancel).not.toHaveBeenCalled()
  })

  it('shows server errors', async () => {
    vi.spyOn(api, 'myBookings').mockResolvedValue([makeBooking()])
    vi.spyOn(api, 'cancelBooking').mockRejectedValue(new Error('Bookings cannot be cancelled after the event has started'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel booking' }))

    expect(await screen.findByText('Bookings cannot be cancelled after the event has started')).toBeInTheDocument()
  })
})
