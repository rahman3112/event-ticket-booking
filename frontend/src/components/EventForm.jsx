import { useState } from 'react'
import { CATEGORIES, toIsoUtc, toLocalInput } from '../lib/events'
import { ErrorMessage, Field, inputClass } from './ui'

function initialValues(event) {
  if (!event) {
    return { code: '', name: '', venue: '', category: 'concert', starts_at: '', ticket_price: '', seats_available: '' }
  }
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    starts_at: toLocalInput(event.starts_at),
    ticket_price: event.ticket_price,
    seats_available: String(event.seats_available),
  }
}

export default function EventForm({ initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => initialValues(initial))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onSubmit({
        ...values,
        starts_at: toIsoUtc(values.starts_at),
        seats_available: Number(values.seats_available),
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorMessage>{error}</ErrorMessage>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event code">
          <input required maxLength={50} value={values.code} onChange={set('code')} className={inputClass} placeholder="CONC-001" />
        </Field>
        <Field label="Category">
          <select value={values.category} onChange={set('category')} className={`${inputClass} capitalize`}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Name">
        <input required maxLength={200} value={values.name} onChange={set('name')} className={inputClass} />
      </Field>
      <Field label="Venue">
        <input required maxLength={200} value={values.venue} onChange={set('venue')} className={inputClass} />
      </Field>
      <Field label="Date & time">
        <input required type="datetime-local" value={values.starts_at} onChange={set('starts_at')} className={inputClass} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ticket price (₹)">
          <input required type="number" min="0" step="0.01" value={values.ticket_price} onChange={set('ticket_price')} className={inputClass} />
        </Field>
        <Field label="Seats">
          <input required type="number" min="0" step="1" value={values.seats_available} onChange={set('seats_available')} className={inputClass} />
        </Field>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">Cancel</button>
        <button type="submit" disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:bg-slate-300">
          {initial ? 'Save changes' : 'Create event'}
        </button>
      </div>
    </form>
  )
}
