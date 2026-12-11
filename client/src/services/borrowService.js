import { apiRequest } from './apiClient'

export const borrowService = {
  getMyBorrows(params) {
    return apiRequest('/borrows/me', { params })
  },
  createBorrowRequest(bookId, pickupDate, note) {
    return apiRequest('/borrows', { method: 'POST', body: { book_id: bookId, pickup_date: pickupDate, reader_note: note } })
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
  confirmPickup(id, payload) {
    return apiRequest(`/borrows/${id}/pickup`, { method: 'PATCH', body: payload })
  },
  rejectBorrow(id, payload) {
    return apiRequest(`/borrows/${id}/reject`, { method: 'PATCH', body: payload })
  },
  returnBorrow(id, payload) {
    return apiRequest(`/borrows/${id}/return`, { method: 'PATCH', body: payload })
  },
}
