import { useState } from 'react'
import { CATEGORIES } from '../lib/events'
import { SearchIcon } from './icons'

const EMPTY = { name: '', venue: '', category: '', date_from: '', date_to: '', min_price: '', max_price: '' }
const small = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200'

export default function SearchFilters({ onSearch }) {
  const [filters, setFilters] = useState(EMPTY)
  const [open, setOpen] = useState(false)
  const set = (field) => (e) => setFilters((f) => ({ ...f, [field]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    // Dates from the picker are local calendar days; send the whole day in UTC.
    if (params.date_from) params.date_from = new Date(`${params.date_from}T00:00`).toISOString()
    if (params.date_to) params.date_to = new Date(`${params.date_to}T23:59:59`).toISOString()
    onSearch(params)
  }

  function clear() {
    setFilters(EMPTY)
    onSearch({})
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search events</span>
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search events"
            value={filters.name}
            onChange={set('name')}
            placeholder="Search by event name"
            className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </label>
        <select aria-label="Category" value={filters.category} onChange={set('category')} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm capitalize focus:border-indigo-500 focus:outline-none">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex gap-2">
          <button type="button" onClick={() => setOpen((o) => !o)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50" aria-expanded={open}>
            {open ? 'Fewer filters' : 'More filters'}
          </button>
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">Search</button>
          <button type="button" onClick={clear} className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-500 hover:text-slate-800">Clear</button>
        </div>
      </div>
      <div className={`${open ? 'grid' : 'hidden'} mt-4 gap-3 sm:grid-cols-2 lg:grid-cols-5`}>
        <label className="text-xs font-medium text-slate-500">Venue<input aria-label="Venue" value={filters.venue} onChange={set('venue')} className={small} /></label>
        <label className="text-xs font-medium text-slate-500">From<input aria-label="From date" type="date" value={filters.date_from} onChange={set('date_from')} className={small} /></label>
        <label className="text-xs font-medium text-slate-500">To<input aria-label="To date" type="date" value={filters.date_to} onChange={set('date_to')} className={small} /></label>
        <label className="text-xs font-medium text-slate-500">Min price<input aria-label="Min price" type="number" min="0" value={filters.min_price} onChange={set('min_price')} className={small} /></label>
        <label className="text-xs font-medium text-slate-500">Max price<input aria-label="Max price" type="number" min="0" value={filters.max_price} onChange={set('max_price')} className={small} /></label>
      </div>
    </form>
  )
}
