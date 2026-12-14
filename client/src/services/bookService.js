import { apiRequest } from './apiClient'

export const bookService = {
  getBooks(params, signal) {
    return apiRequest('/books', { params, signal })
  },
  getBookDetail(id, signal) {
    return apiRequest(`/books/${id}`, { signal })
  },
  createBook(payload) {
    return apiRequest('/books', { method: 'POST', body: payload })
  },
  updateBook(id, payload) {
    return apiRequest(`/books/${id}`, { method: 'PUT', body: payload })
  },
  deleteBook(id) {
    return apiRequest(`/books/${id}`, { method: 'DELETE' })
  },

  getCopies(params, signal) {
    return apiRequest('/copies', { params, signal })
  },
  getBookCopies(bookId) {
    return apiRequest(`/books/${bookId}/copies`)
  },
  createCopy(bookId, payload) {
    return apiRequest(`/books/${bookId}/copies`, { method: 'POST', body: payload })
  },
  updateCopy(copyId, payload) {
    return apiRequest(`/copies/${copyId}`, { method: 'PATCH', body: payload })
  },

  getAuthors(signal) {
    return apiRequest('/authors', { signal })
  },
  createAuthor(payload) {
    return apiRequest('/authors', { method: 'POST', body: payload })
  },
  updateAuthor(id, payload) {
    return apiRequest(`/authors/${id}`, { method: 'PUT', body: payload })
  },
  deleteAuthor(id) {
    return apiRequest(`/authors/${id}`, { method: 'DELETE' })
  },

  getCategories(signal) {
    return apiRequest('/categories', { signal })
  },
  createCategory(payload) {
    return apiRequest('/categories', { method: 'POST', body: payload })
  },
  updateCategory(id, payload) {
    return apiRequest(`/categories/${id}`, { method: 'PUT', body: payload })
  },
  deleteCategory(id) {
    return apiRequest(`/categories/${id}`, { method: 'DELETE' })
  },
}
