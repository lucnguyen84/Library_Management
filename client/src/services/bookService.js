import { apiRequest } from './apiClient'

export const bookService = {
  getBooks(params) {
    return apiRequest('/books', { params })
  },
  getBookDetail(id) {
    return apiRequest(`/books/${id}`)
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

  getCopies(params) {
    return apiRequest('/copies', { params })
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

  getAuthors() {
    return apiRequest('/authors')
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

  getCategories() {
    return apiRequest('/categories')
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
