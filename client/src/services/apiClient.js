import { handleMockRequest, resetMockDatabase } from './mockApiAdapter'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')

// Mặc định chạy chế độ giả lập REST API cục bộ khi chưa bật backend thật (VITE_USE_MOCK_API !== 'false')
export const USE_MOCK_API = String(import.meta.env.VITE_USE_MOCK_API ?? 'true').toLowerCase() !== 'false'

const TOKEN_STORAGE_KEY = 'library_auth_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
  }
}

export class ApiError extends Error {
  constructor(message, status = 400, details = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

function buildQueryString(params) {
  if (!params) return ''
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val))
    }
  })
  const str = sp.toString()
  return str ? `?${str}` : ''
}

export async function apiRequest(path, { method = 'GET', params, body } = {}) {
  const token = getStoredToken()
  const query = buildQueryString(params)
  const fullPath = `${path}${query}`

  if (USE_MOCK_API) {
    return handleMockRequest({ method, path: fullPath, body, token })
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${fullPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('[API]', method, `${API_BASE_URL}${fullPath}`, err)
    }
    throw new ApiError(
      `Không thể kết nối đến máy chủ API (${API_BASE_URL}). Vui lòng kiểm tra backend đang chạy và cấu hình CORS.`,
      0
    )
  }

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    const message = payload?.message || payload?.error || `Yêu cầu thất bại (HTTP ${response.status}).`
    throw new ApiError(message, response.status, payload?.errors || null)
  }

  return payload
}

export { resetMockDatabase }
