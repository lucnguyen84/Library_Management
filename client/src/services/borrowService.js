import { apiRequest } from './apiClient'

export const borrowService = {
  getMyBorrows(params) {
    return apiRequest('/borrows/me', { params })
  },
  createBorrowRequest(bookId) {
    return apiRequest('/borrows', { method: 'POST', body: { book_id: bookId } })
  },
  cancelBorrow(id) {
    return apiRequest(`/borrows/${id}/cancel`, { method: 'PATCH' })
  },
  getAllBorrows(params) {
    return apiRequest('/borrows', { params })
  },
  approveBorrow(id, payload) {
    return apiRequest(`/borrows/${id}/approve`, { method: 'PATCH', body: payload })
  },
  rejectBorrow(id, payload) {
    return apiRequest(`/borrows/${id}/reject`, { method: 'PATCH', body: payload })
  },
  returnBorrow(id, payload) {
    return apiRequest(`/borrows/${id}/return`, { method: 'PATCH', body: payload })
  },
}
