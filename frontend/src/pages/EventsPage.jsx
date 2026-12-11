import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import EventCard from '../components/EventCard'
import EventForm from '../components/EventForm'
import SearchFilters from '../components/SearchFilters'
import { PlusIcon, TicketIcon } from '../components/icons'
import { ErrorMessage, Field, Modal, Spinner, Toast, inputClass } from '../components/ui'
import { formatPrice } from '../lib/events'
import { useToast } from '../lib/useToast'

function AddSeatsForm({ event, onSubmit, onCancel }) {
  const [seats, setSeats] = useState('10')
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await onSubmit(Number(seats))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorMessage>{error}</ErrorMessage>
      <p className="text-sm text-slate-600">{event.name} currently has <strong>{event.seats_available}</strong> seats.</p>
      <Field label="Seats to add">
        <input type="number" min="1" step="1" required value={seats} onChange={(e) => setSeats(e.target.value)} className={inputClass} />
      </Field>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Cancel</button>
        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500">Add seats</button>
      </div>
    </form>
  )
}

export default function EventsPage() {
  const { user } = useAuth()
  const isAdmin = Boolean(user?.is_admin)
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null) // { type: 'create' | 'edit' | 'seats', event? }
  const { toast, show, dismiss } = useToast()

  const load = useCallback(async (criteria = filters) => {
    setError('')
    try {
      const hasFilters = Object.keys(criteria).length > 0
      setEvents(hasFilters ? await api.searchEvents(criteria) : await api.listEvents())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function search(criteria) {
    setFilters(criteria)
    setLoading(true)
    load(criteria)
  }

  async function book(event, tickets) {
    try {
      await api.bookTickets(event.id, tickets)
      show(`Booked ${tickets} ${tickets === 1 ? 'ticket' : 'tickets'} for ${event.name} · ${formatPrice(Number(event.ticket_price) * tickets)}`)
      await load()
    } catch (err) {
      show(err.message, 'error')
    }
  }

  async function remove(event) {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return
    try {
      await api.deleteEvent(event.id)
      show(`Deleted ${event.name}`)
      await load()
    } catch (err) {
      show(err.message, 'error')
    }
  }

  async function save(data) {
    if (dialog.type === 'edit') {
      await api.updateEvent(dialog.event.id, data)
      show('Event updated')
    } else {
      await api.createEvent(data)
      show('Event created')
    }
    setDialog(null)
    await load()
  }

  async function addSeats(seats) {
    await api.addSeats(dialog.event.id, seats)
    show(`Added ${seats} seats to ${dialog.event.name}`)
    setDialog(null)
    await load()
  }

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-6 py-10 text-white shadow-lg sm:px-10">
        <TicketIcon className="absolute -right-6 -top-6 h-48 w-48 rotate-12 opacity-10" />
        <p className="text-sm font-medium text-indigo-100">Hi {user?.name?.split(' ')[0]} 👋</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">Find your next live experience</h1>
        <p className="mt-2 max-w-xl text-indigo-100">Concerts, conferences, sports and theatre. Book seats in seconds.</p>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setDialog({ type: 'create' })}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow hover:bg-indigo-50"
          >
            <PlusIcon className="h-4 w-4" /> New event
          </button>
        )}
      </section>

      <SearchFilters onSearch={search} />
      <ErrorMessage>{error}</ErrorMessage>

      {loading ? (
        <Spinner />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-500">
          No events found. Try different filters.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={book}
              isAdmin={isAdmin}
              onEdit={(e) => setDialog({ type: 'edit', event: e })}
              onDelete={remove}
              onAddSeats={(e) => setDialog({ type: 'seats', event: e })}
            />
          ))}
        </div>
      )}

      {(dialog?.type === 'create' || dialog?.type === 'edit') && (
        <Modal title={dialog.type === 'edit' ? 'Edit event' : 'New event'} onClose={() => setDialog(null)}>
          <EventForm initial={dialog.event} onSubmit={save} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      {dialog?.type === 'seats' && (
        <Modal title="Add seats" onClose={() => setDialog(null)}>
          <AddSeatsForm event={dialog.event} onSubmit={addSeats} onCancel={() => setDialog(null)} />
        </Modal>
      )}
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
