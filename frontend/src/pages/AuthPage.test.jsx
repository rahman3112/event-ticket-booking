import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { api } from '../api/client'

const user = { id: 1, name: 'Asha Rao', email: 'asha@example.com', is_admin: false }

function renderAt(path) {
  return render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
}

afterEach(() => vi.restoreAllMocks())

describe('authentication pages', () => {
  it('sends signed-out visitors to the login page', () => {
    renderAt('/bookings')
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })

  it('signs in and opens the dashboard', async () => {
    vi.spyOn(api, 'login').mockResolvedValue({ access_token: 't', user })
    vi.spyOn(api, 'listEvents').mockResolvedValue([])
    renderAt('/login')

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret1')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(api.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret1' })
    expect(await screen.findByText('Hi Asha 👋')).toBeInTheDocument()
  })

  it('shows a clear error for wrong credentials', async () => {
    vi.spyOn(api, 'login').mockRejectedValue(new Error('Invalid email or password'))
    renderAt('/login')

    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('registers, signs the new user in and lands on the dashboard', async () => {
    vi.spyOn(api, 'register').mockResolvedValue(user)
    vi.spyOn(api, 'login').mockResolvedValue({ access_token: 't', user })
    vi.spyOn(api, 'listEvents').mockResolvedValue([])
    renderAt('/register')

    await userEvent.type(screen.getByLabelText('Full name'), 'Asha Rao')
    await userEvent.type(screen.getByLabelText('Email'), 'asha@example.com')
    await userEvent.type(screen.getByLabelText('Password'), 'secret1')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(api.register).toHaveBeenCalledWith({ name: 'Asha Rao', email: 'asha@example.com', password: 'secret1' })
    expect(await screen.findByText('Hi Asha 👋')).toBeInTheDocument()
  })

  it('logs out from the navigation bar', async () => {
    localStorage.setItem('ticketly.session', JSON.stringify({ token: 't', user }))
    vi.spyOn(api, 'listEvents').mockResolvedValue([])
    renderAt('/')

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument()
  })
})
