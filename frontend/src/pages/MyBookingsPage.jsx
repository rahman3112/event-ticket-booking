import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import BookingCard from '../components/BookingCard'
import { ErrorMessage, Spinner, Toast } from '../components/ui'
import { useToast } from '../lib/useToast'

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { toast, show, dismiss } = useToast()

  async function load() {
    try {
      setBookings(await api.myBookings())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function cancel(booking) {
    if (!window.confirm(`Cancel your ${booking.tickets} ticket(s) for ${booking.event.name}?`)) return
    try {
      await api.cancelBooking(booking.id)
      show('Booking cancelled and seats released')
      await load()
    } catch (err) {
      show(err.message, 'error')
    }
  }

  const active = bookings.filter((b) => b.status === 'confirmed').length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My bookings</h1>
        <p className="text-sm text-slate-500">{active} active · {bookings.length - active} cancelled</p>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center text-slate-500">
          You have no bookings yet. <Link to="/" className="font-semibold text-indigo-600 hover:underline">Browse events</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => <BookingCard key={b.id} booking={b} onCancel={cancel} />)}
        </div>
      )}
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
