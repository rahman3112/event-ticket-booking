import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { TicketIcon } from '../components/icons'
import { ErrorMessage, Field, inputClass } from '../components/ui'

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (isRegister) await register(form.name, form.email, form.password)
      else await login(form.email, form.password)
      navigate('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      <div className="relative hidden flex-1 overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 text-xl font-bold"><TicketIcon className="h-7 w-7" /> Ticketly</div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Every great night out<br />starts with a ticket.</h2>
          <p className="mt-4 max-w-md text-indigo-100">Discover concerts, conferences, matches and plays, and book your seats in a few taps.</p>
        </div>
        <TicketIcon className="absolute -bottom-16 -right-16 h-96 w-96 rotate-12 opacity-10" />
      </div>

      <div className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 text-xl font-bold text-indigo-600 lg:hidden"><TicketIcon className="h-7 w-7" /> Ticketly</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-1 text-sm text-slate-500">{isRegister ? 'Start booking in under a minute.' : 'Sign in to book and manage tickets.'}</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <ErrorMessage>{error}</ErrorMessage>
            {isRegister && (
              <Field label="Full name"><input required value={form.name} onChange={set('name')} className={inputClass} autoComplete="name" /></Field>
            )}
            <Field label="Email"><input required type="email" value={form.email} onChange={set('email')} className={inputClass} autoComplete="email" /></Field>
            <Field label="Password">
              <input required type="password" minLength={6} value={form.password} onChange={set('password')} className={inputClass} autoComplete={isRegister ? 'new-password' : 'current-password'} />
            </Field>
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:bg-slate-300">
              {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {isRegister ? 'Already have an account? ' : 'New here? '}
            <Link to={isRegister ? '/login' : '/register'} className="font-semibold text-indigo-600 hover:underline">
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
