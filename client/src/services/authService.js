import { apiRequest } from './apiClient'

export const authService = {
  register(payload) {
    return apiRequest('/auth/register', { method: 'POST', body: payload })
  },
  login(payload) {
    return apiRequest('/auth/login', { method: 'POST', body: payload })
  },
  loginWithGoogle(credential) {
    return apiRequest('/auth/google', { method: 'POST', body: { credential } })
  },
  logout() {
    return apiRequest('/auth/logout', { method: 'POST' })
  },
  getMe() {
    return apiRequest('/auth/me')
  },
  updateProfile(payload) {
    return apiRequest('/auth/profile', { method: 'PATCH', body: payload })
  },
  changePassword(payload) {
    return apiRequest('/auth/password', { method: 'PATCH', body: payload })
  },
}
