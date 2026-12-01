import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, setUnauthorizedHandler, tokenStore } from '../api/client'
import type { Admin } from '../api/types'

interface AuthState {
  admin: Admin | null
  loading: boolean
  isAdmin: boolean
  login: (login: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))
  const queryClient = useQueryClient()

  const reset = useCallback(() => {
    tokenStore.set(null)
    setAdmin(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    setUnauthorizedHandler(reset)
    if (!tokenStore.get()) return
    api.get<{ data: Admin }>('/auth/me')
      .then((r) => setAdmin(r.data))
      .catch(reset)
      .finally(() => setLoading(false))
  }, [reset])

  const login = useCallback(async (login: string, password: string) => {
    const r = await api.post<{ token: string; admin: Admin }>('/auth/login', { login, password })
    tokenStore.set(r.token)
    setAdmin(r.admin)
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => {})
    reset()
  }, [reset])

  const value = useMemo(
    () => ({ admin, loading, isAdmin: admin?.role === 'admin', login, logout }),
    [admin, loading, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth вне AuthProvider')
  return ctx
}
