import { useState } from 'react'
import { bookingAvailability, formatDateTime, formatPrice } from '../lib/events'
import { styleFor } from './categoryStyles'
import { CalendarIcon, PinIcon, SeatIcon } from './icons'

export default function EventCard({ event, onBook, isAdmin = false, onEdit, onDelete, onAddSeats }) {
  const [quantity, setQuantity] = useState('1')
  const [busy, setBusy] = useState(false)
  const { canBook, reason } = bookingAvailability(event)
  const { gradient, badge, Icon } = styleFor(event.category)

  const tickets = Number(quantity)
  const validQuantity = Number.isInteger(tickets) && tickets >= 1
  const tooMany = validQuantity && tickets > event.seats_available
  const fewSeats = event.seats_available > 0 && event.seats_available <= 10

  async function handleBook(e) {
    e.preventDefault()
    setBusy(true)
    try {
      await onBook(event, tickets)
      setQuantity('1')
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className={`relative flex h-28 items-end bg-gradient-to-br ${gradient} p-4 text-white`}>
        <Icon className="absolute right-4 top-4 h-14 w-14 opacity-25 transition group-hover:scale-110" />
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">
          {event.code}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold leading-snug text-slate-900">{event.name}</h3>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badge}`}>
            {event.category}
          </span>
        </div>

        <ul className="space-y-1.5 text-sm text-slate-600">
          <li className="flex items-center gap-2"><CalendarIcon className="h-4 w-4 text-slate-400" />{formatDateTime(event.starts_at)}</li>
          <li className="flex items-center gap-2"><PinIcon className="h-4 w-4 text-slate-400" /><span>{event.venue}</span></li>
          <li className={`flex items-center gap-2 ${fewSeats ? 'font-medium text-amber-600' : ''}`}>
            <SeatIcon className="h-4 w-4 text-slate-400" />
            <span>{event.seats_available} seats left</span>
          </li>
        </ul>

        <div className="mt-auto flex items-baseline justify-between border-t border-slate-100 pt-3">
          <span className="text-xs uppercase tracking-wide text-slate-400">per ticket</span>
          <span className="text-xl font-bold text-slate-900">{formatPrice(event.ticket_price)}</span>
        </div>

        <form onSubmit={handleBook} className="flex items-end gap-2">
          <label className="flex flex-col text-xs font-medium text-slate-500">
            Tickets
            <input
              type="number"
              min="1"
              max={Math.max(event.seats_available, 1)}
              step="1"
              value={quantity}
              disabled={!canBook}
              onChange={(e) => setQuantity(e.target.value)}
              className="mt-1 w-20 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:bg-slate-100"
            />
          </label>
          <button
            type="submit"
            disabled={!canBook || !validQuantity || tooMany || busy}
            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {canBook ? 'Book' : reason}
          </button>
        </form>
        {canBook && validQuantity && !tooMany && tickets > 1 && (
          <p className="text-sm text-slate-500">Total <span className="font-semibold text-slate-800">{formatPrice(Number(event.ticket_price) * tickets)}</span></p>
        )}
        {canBook && tooMany && (
          <p className="text-sm text-rose-600">Only {event.seats_available} seats left</p>
        )}

        {isAdmin && (
          <div className="flex gap-2 border-t border-slate-100 pt-3 text-sm">
            <button type="button" onClick={() => onEdit(event)} className="flex-1 rounded-lg px-3 py-1.5 font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Edit</button>
            <button type="button" onClick={() => onAddSeats(event)} className="flex-1 rounded-lg px-3 py-1.5 font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50">Add seats</button>
            <button type="button" onClick={() => onDelete(event)} className="flex-1 rounded-lg px-3 py-1.5 font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50">Delete</button>
          </div>
        )}
      </div>
    </article>
  )
}
