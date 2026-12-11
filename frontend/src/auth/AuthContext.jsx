import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, onUnauthorized, setToken } from '../api/client'

const STORAGE_KEY = 'ticketly.session'
const AuthContext = createContext(null)

function loadSession() {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (session?.token) {
      setToken(session.token)
      return session
    }
  } catch {
    /* a corrupt entry is treated as signed out */
  }
  return null
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession)

  const login = useCallback(async (email, password) => {
    const { access_token: token, user } = await api.login({ email, password })
    const next = { token, user }
    setToken(token)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setSession(next)
    return user
  }, [])

  const register = useCallback(async (name, email, password) => {
    await api.register({ name, email, password })
    return login(email, password)
  }, [login])

  const logout = useCallback(() => {
    setToken(null)
    localStorage.removeItem(STORAGE_KEY)
    setSession(null)
  }, [])

  useEffect(() => {
    onUnauthorized(logout)
    return () => onUnauthorized(null)
  }, [logout])

  const value = useMemo(
    () => ({ user: session?.user ?? null, login, register, logout }),
    [session, login, register, logout],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
