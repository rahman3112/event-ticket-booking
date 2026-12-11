import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import EventForm from './EventForm'
import { makeEvent } from '../test/factories'

async function fill(label, value) {
  const field = screen.getByLabelText(label)
  await userEvent.clear(field)
  await userEvent.type(field, value)
}

describe('EventForm', () => {
  it('submits a new event in the shape the API expects', async () => {
    const onSubmit = vi.fn().mockResolvedValue()
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />)

    await fill('Event code', 'conf-01')
    await fill('Name', 'PyCon India')
    await fill('Venue', 'HICC, Hyderabad')
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'conference')
    await fill('Date & time', '2027-03-01T18:00')
    await fill('Ticket price (₹)', '1800')
    await fill('Seats', '250')
    await userEvent.click(screen.getByRole('button', { name: 'Create event' }))

    expect(onSubmit).toHaveBeenCalledWith({
      code: 'conf-01',
      name: 'PyCon India',
      venue: 'HICC, Hyderabad',
      category: 'conference',
      starts_at: new Date('2027-03-01T18:00').toISOString(),
      ticket_price: '1800',
      seats_available: 250,
    })
  })

  it('pre-fills the form when editing', () => {
    render(<EventForm initial={makeEvent({ name: 'Hamlet', code: 'THTR-1' })} onSubmit={vi.fn()} onCancel={vi.fn()} />)

    expect(screen.getByLabelText('Name')).toHaveValue('Hamlet')
    expect(screen.getByLabelText('Event code')).toHaveValue('THTR-1')
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument()
  })

  it('shows the server error, for example a duplicate code', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Event code 'THTR-1' already exists"))
    render(<EventForm initial={makeEvent({ code: 'THTR-1' })} onSubmit={onSubmit} onCancel={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Event code 'THTR-1' already exists")
  })
})
