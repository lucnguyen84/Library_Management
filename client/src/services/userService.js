import { apiRequest } from './apiClient'

export const userService = {
  getUsers(params, signal) {
    return apiRequest('/users', { params, signal })
  },
  createUser(payload) {
    return apiRequest('/users', { method: 'POST', body: payload })
  },
  updateUserRole(id, role) {
    return apiRequest(`/users/${id}/role`, { method: 'PATCH', body: { role } })
  },
  updateUserStatus(id, status) {
    return apiRequest(`/users/${id}/status`, { method: 'PATCH', body: { status } })
  },
}
