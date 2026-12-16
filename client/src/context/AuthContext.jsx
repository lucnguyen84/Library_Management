import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authService } from '../services/authService'
import { getStoredToken, setStoredToken } from '../services/apiClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const hydrateSession = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const data = await authService.getMe()
      if (getStoredToken() === token) setUser(data.user)
    } catch {
      if (getStoredToken() !== token) return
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

  const verifyRegistration = useCallback(async (payload) => {
    const data = await authService.verifyRegistration(payload)
    setStoredToken(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    const token = getStoredToken()
    try {
      await authService.logout()
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất cục bộ
    }
    if (getStoredToken() === token) {
      setStoredToken(null)
      setUser(null)
    }
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setUser(updatedUser)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        loginWithGoogle,
        verifyRegistration,
        logout,
        updateUser,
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
