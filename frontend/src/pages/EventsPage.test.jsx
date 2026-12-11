import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import EventsPage from './EventsPage'
import { AuthProvider } from '../auth/AuthContext'
import { api } from '../api/client'
import { makeEvent } from '../test/factories'

function renderPage(user = { id: 1, name: 'Asha', email: 'a@b.com', is_admin: false }) {
  localStorage.setItem('ticketly.session', JSON.stringify({ token: 't', user }))
  return render(<MemoryRouter><AuthProvider><EventsPage /></AuthProvider></MemoryRouter>)
}

beforeEach(() => vi.spyOn(window, 'confirm').mockReturnValue(true))
afterEach(() => vi.restoreAllMocks())

describe('EventsPage', () => {
  it('lists upcoming events', async () => {
    vi.spyOn(api, 'listEvents').mockResolvedValue([makeEvent({ name: 'PyCon India' })])

    renderPage()

    expect(await screen.findByRole('heading', { name: 'PyCon India' })).toBeInTheDocument()
  })

  it('books tickets and updates the seats left', async () => {
    const event = makeEvent({ seats_available: 10 })
    vi.spyOn(api, 'listEvents')
      .mockResolvedValueOnce([event])
      .mockResolvedValueOnce([{ ...event, seats_available: 8 }])
    const book = vi.spyOn(api, 'bookTickets').mockResolvedValue({ id: 5 })
    renderPage()

    const card = (await screen.findByRole('heading', { name: event.name })).closest('article')
    const quantity = within(card).getByLabelText('Tickets')
    await userEvent.clear(quantity)
    await userEvent.type(quantity, '2')
    await userEvent.click(within(card).getByRole('button', { name: 'Book' }))

    expect(book).toHaveBeenCalledWith(event.id, 2)
    expect(await screen.findByText(/Booked 2 tickets/)).toBeInTheDocument()
    expect(await within(card).findByText('8 seats left')).toBeInTheDocument()
  })

  it('shows booking errors from the server', async () => {
    vi.spyOn(api, 'listEvents').mockResolvedValue([makeEvent()])
    vi.spyOn(api, 'bookTickets').mockRejectedValue(new Error('Only 1 seats available'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Book' }))

    expect(await screen.findByText('Only 1 seats available')).toBeInTheDocument()
  })

  it('searches with filters', async () => {
    vi.spyOn(api, 'listEvents').mockResolvedValue([])
    const search = vi.spyOn(api, 'searchEvents').mockResolvedValue([makeEvent({ name: 'Found it' })])
    renderPage()

    await userEvent.type(await screen.findByLabelText('Search events'), 'found')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(search).toHaveBeenCalledWith(expect.objectContaining({ name: 'found' }))
    expect(await screen.findByRole('heading', { name: 'Found it' })).toBeInTheDocument()
  })

  it('lets admins delete an event', async () => {
    const event = makeEvent({ name: 'Old show' })
    vi.spyOn(api, 'listEvents').mockResolvedValueOnce([event]).mockResolvedValueOnce([])
    const remove = vi.spyOn(api, 'deleteEvent').mockResolvedValue(null)
    renderPage({ id: 9, name: 'Admin', email: 'admin@x.com', is_admin: true })

    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))

    expect(remove).toHaveBeenCalledWith(event.id)
    expect(await screen.findByText(/No events found/)).toBeInTheDocument()
  })
})
