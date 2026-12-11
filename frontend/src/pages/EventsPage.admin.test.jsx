import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import EventsPage from './EventsPage'
import { AuthProvider } from '../auth/AuthContext'
import { api } from '../api/client'
import { makeEvent } from '../test/factories'

const admin = { id: 9, name: 'Admin', email: 'admin@x.com', is_admin: true }

function renderAsAdmin() {
  localStorage.setItem('ticketly.session', JSON.stringify({ token: 't', user: admin }))
  return render(<MemoryRouter><AuthProvider><EventsPage /></AuthProvider></MemoryRouter>)
}

afterEach(() => vi.restoreAllMocks())

describe('EventsPage for admins', () => {
  it('hides admin controls from regular users', async () => {
    localStorage.setItem('ticketly.session', JSON.stringify({ token: 't', user: { ...admin, is_admin: false } }))
    vi.spyOn(api, 'listEvents').mockResolvedValue([makeEvent()])
    render(<MemoryRouter><AuthProvider><EventsPage /></AuthProvider></MemoryRouter>)

    await screen.findByRole('button', { name: 'Book' })
    expect(screen.queryByRole('button', { name: 'New event' })).not.toBeInTheDocument()
  })

  it('creates an event from the dialog', async () => {
    vi.spyOn(api, 'listEvents').mockResolvedValue([])
    const create = vi.spyOn(api, 'createEvent').mockResolvedValue({})
    renderAsAdmin()

    await userEvent.click(await screen.findByRole('button', { name: 'New event' }))
    const dialog = screen.getByRole('dialog', { name: 'New event' })
    await userEvent.type(within(dialog).getByLabelText('Event code'), 'NEW-1')
    await userEvent.type(within(dialog).getByLabelText('Name'), 'New show')
    await userEvent.type(within(dialog).getByLabelText('Venue'), 'Hall')
    await userEvent.type(within(dialog).getByLabelText('Date & time'), '2027-05-01T19:00')
    await userEvent.type(within(dialog).getByLabelText('Ticket price (₹)'), '500')
    await userEvent.type(within(dialog).getByLabelText('Seats'), '40')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create event' }))

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ code: 'NEW-1', seats_available: 40 }))
    expect(await screen.findByText('Event created')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('edits an event', async () => {
    const event = makeEvent({ name: 'Old name' })
    vi.spyOn(api, 'listEvents').mockResolvedValue([event])
    const update = vi.spyOn(api, 'updateEvent').mockResolvedValue({})
    renderAsAdmin()

    await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    const name = within(screen.getByRole('dialog')).getByLabelText('Name')
    await userEvent.clear(name)
    await userEvent.type(name, 'New name')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(update).toHaveBeenCalledWith(event.id, expect.objectContaining({ name: 'New name' }))
    expect(await screen.findByText('Event updated')).toBeInTheDocument()
  })

  it('adds seats and shows validation errors from the server', async () => {
    const event = makeEvent({ seats_available: 0 })
    vi.spyOn(api, 'listEvents').mockResolvedValue([event])
    const addSeats = vi.spyOn(api, 'addSeats')
      .mockRejectedValueOnce(new Error('Number of seats to add must be at least 1'))
      .mockResolvedValueOnce({})
    renderAsAdmin()

    await userEvent.click(await screen.findByRole('button', { name: 'Add seats' }))
    const dialog = screen.getByRole('dialog', { name: 'Add seats' })
    const seats = within(dialog).getByLabelText('Seats to add')
    await userEvent.clear(seats)
    await userEvent.type(seats, '25')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('at least 1')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Add seats' }))

    expect(addSeats).toHaveBeenLastCalledWith(event.id, 25)
    expect(await screen.findByText(`Added 25 seats to ${event.name}`)).toBeInTheDocument()
  })

  it('does not delete when the admin cancels the confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    vi.spyOn(api, 'listEvents').mockResolvedValue([makeEvent()])
    const remove = vi.spyOn(api, 'deleteEvent')
    renderAsAdmin()

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))

    expect(remove).not.toHaveBeenCalled()
  })

  it('explains why an event with bookings cannot be deleted', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.spyOn(api, 'listEvents').mockResolvedValue([makeEvent()])
    vi.spyOn(api, 'deleteEvent').mockRejectedValue(new Error('Cannot delete an event with confirmed bookings'))
    renderAsAdmin()

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))

    expect(await screen.findByText('Cannot delete an event with confirmed bookings')).toBeInTheDocument()
  })

  it('shows an error when events cannot be loaded', async () => {
    vi.spyOn(api, 'listEvents').mockRejectedValue(new Error('Cannot reach the server. Is the backend running?'))
    renderAsAdmin()

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
  })
})
