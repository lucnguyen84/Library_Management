import { AppError } from '../utils/appError.js'

/**
 * Forwards unmatched routes as structured 404 AppErrors.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Endpoint không tồn tại: ${req.method} ${req.originalUrl}`, 404))
}

/**
 * Centralized Express error handler returning clear JSON responses without leaking internals.
 */
export function errorHandler(err, _req, res, _next) {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Dữ liệu JSON gửi lên không hợp lệ.' })
  }

  if (err instanceof AppError || err?.isOperational) {
    const body = { message: err.message }
    if (err.errors) {
      body.errors = err.errors
    }
    return res.status(err.statusCode || 400).json(body)
  }

  console.error('[Unhandled Error]', process.env.NODE_ENV === 'production' ? err.code || err.name : err)
  return res.status(500).json({ message: 'Lỗi hệ thống. Vui lòng thử lại sau.' })
}
