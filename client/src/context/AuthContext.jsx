import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '../services/authService'
import { getStoredToken, setStoredToken } from '../services/apiClient'

const AuthContext = createContext(null)

const DEMO_ROLE_CREDENTIALS = {
  member: { email: 'member@library.local', password: 'Member123!' },
  librarian: { email: 'librarian@library.local', password: 'Librarian123!' },
  admin: { email: 'admin@library.local', password: 'Admin123!' },
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [switchingRole, setSwitchingRole] = useState(false)

  const hydrateSession = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const data = await authService.getMe()
      setUser(data.user)
    } catch {
      setStoredToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    hydrateSession()
  }, [hydrateSession])

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials)
    setStoredToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const loginWithGoogle = useCallback(async (credential) => {
    const data = await authService.loginWithGoogle(credential)
    setStoredToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authService.register(payload)
    setStoredToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất cục bộ
    }
    setStoredToken(null)
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser)
  }, [])

  const switchDemoRole = useCallback(async (role) => {
    setSwitchingRole(true)
    try {
      if (role === 'guest') {
        try {
          await authService.logout()
        } catch {
          // ignore
        }
        setStoredToken(null)
        setUser(null)
        return null
      }
      const creds = DEMO_ROLE_CREDENTIALS[role]
      if (!creds) return null
      const data = await authService.login(creds)
      setStoredToken(data.token)
      setUser(data.user)
      return data.user
    } finally {
      setSwitchingRole(false)
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        switchingRole,
        isAuthenticated: Boolean(user),
        login,
        loginWithGoogle,
        register,
        logout,
        updateUser,
        switchDemoRole,
        refreshSession: hydrateSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
