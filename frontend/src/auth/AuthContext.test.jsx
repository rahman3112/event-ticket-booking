import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import { api } from '../api/client'

function Probe() {
  const { user, login, logout } = useAuth()
  return (
    <div>
      <span>{user ? `Hi ${user.name}` : 'Signed out'}</span>
      <button onClick={() => login('a@b.com', 'secret1')}>login</button>
      <button onClick={logout}>logout</button>
    </div>
  )
}

afterEach(() => vi.restoreAllMocks())

describe('AuthProvider', () => {
  it('logs in, remembers the session and logs out', async () => {
    vi.spyOn(api, 'login').mockResolvedValue({
      access_token: 'tok', user: { id: 1, name: 'Asha', email: 'a@b.com', is_admin: false },
    })
    render(<AuthProvider><Probe /></AuthProvider>)

    await act(() => screen.getByText('login').click())
    expect(screen.getByText('Hi Asha')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('ticketly.session')).token).toBe('tok')

    await act(() => screen.getByText('logout').click())
    expect(screen.getByText('Signed out')).toBeInTheDocument()
    expect(localStorage.getItem('ticketly.session')).toBeNull()
  })

  it('restores a saved session', () => {
    localStorage.setItem('ticketly.session', JSON.stringify({
      token: 'tok', user: { id: 1, name: 'Ravi', email: 'r@b.com', is_admin: true },
    }))

    render(<AuthProvider><Probe /></AuthProvider>)

    expect(screen.getByText('Hi Ravi')).toBeInTheDocument()
  })
})
