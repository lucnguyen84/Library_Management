import { apiRequest } from './apiClient'

export const reviewService = {
  createReview(bookId, payload) {
    return apiRequest(`/books/${bookId}/reviews`, { method: 'POST', body: payload })
  },
  updateReview(id, payload) {
    return apiRequest(`/reviews/${id}`, { method: 'PUT', body: payload })
  },
  deleteReview(id) {
    return apiRequest(`/reviews/${id}`, { method: 'DELETE' })
  },
  getAllReviews(params, signal) {
    return apiRequest('/reviews', { params, signal })
  },
  moderateReview(id, payload) {
    return apiRequest(`/reviews/${id}/moderate`, { method: 'PATCH', body: payload })
  },
}
