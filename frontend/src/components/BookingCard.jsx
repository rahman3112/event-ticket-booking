import { canCancel, formatDateTime, formatPrice } from '../lib/events'
import { styleFor } from './categoryStyles'
import { CalendarIcon, PinIcon } from './icons'

export default function BookingCard({ booking, onCancel }) {
  const { event } = booking
  const { gradient, Icon } = styleFor(event.category)
  const cancelled = booking.status === 'cancelled'

  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row ${cancelled ? 'opacity-70' : ''}`}>
      <div className={`flex items-center justify-center bg-gradient-to-br ${gradient} p-5 text-white sm:w-32`}>
        <Icon className="h-10 w-10" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">{event.name}</h3>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cancelled ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-700'}`}>
              {cancelled ? 'Cancelled' : 'Confirmed'}
            </span>
          </div>
          <p className="flex items-center gap-2 text-sm text-slate-600"><CalendarIcon className="h-4 w-4 text-slate-400" />{formatDateTime(event.starts_at)}</p>
          <p className="flex items-center gap-2 text-sm text-slate-600"><PinIcon className="h-4 w-4 text-slate-400" />{event.venue}</p>
          <p className="text-xs text-slate-400">Booked {formatDateTime(booking.booked_at)} · #{booking.id}</p>
        </div>
        <div className="flex items-center gap-4 sm:flex-col sm:items-end">
          <div className="text-right">
            <p className="text-sm text-slate-500">{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</p>
            <p className="text-lg font-bold text-slate-900">{formatPrice(booking.total_price)}</p>
          </div>
          {canCancel(booking) && (
            <button
              type="button"
              onClick={() => onCancel(booking)}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-50"
            >
              Cancel booking
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
