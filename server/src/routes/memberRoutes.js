import { Router } from 'express'
import { pool } from '../config/db.js'
import { authorize } from '../middlewares/authMiddleware.js'
import { AppError } from '../utils/appError.js'

function reviewInput(body) {
  const rating = body?.rating
  const comment = typeof body?.comment === 'string' ? body.comment.trim() : ''
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('Vui lòng chấm từ 1 đến 5 sao.', 400)
  }
  if (comment.length < 5 || Buffer.byteLength(comment) > 65535) {
    throw new AppError('Nhận xét cần ít nhất 5 ký tự và tối đa 65.535 byte.', 400)
  }
  return { rating, comment }
}

export function createMemberRouter(authenticate, db = pool) {
  const router = Router()
  function action(method, path, handler) {
    router[method](path, authenticate, authorize('member'), async (req, res, next) => {
      try {
        const id = Number(req.params.id)
        if (!Number.isSafeInteger(id) || id < 1) throw new AppError('Mã không hợp lệ.', 400)
        const result = await handler(id, req.auth.userId, req.body)
        res.status(method === 'post' ? 201 : 200).json(result)
      } catch (error) {
        next(error)
      }
    })
  }

  action('patch', '/borrows/:id/cancel', async (id, userId) => {
    const [result] = await db.execute(
      "UPDATE borrow_records SET status = 'cancelled' WHERE id = ? AND user_id = ? AND status = 'pending'",
      [id, userId]
    )
    if (!result.affectedRows) throw new AppError('Chỉ có thể hủy phiếu của bạn đang chờ duyệt.', 409)
    return { id, status: 'cancelled' }
  })

  action('post', '/books/:id/reviews', async (bookId, userId, body) => {
    const { rating, comment } = reviewInput(body)
    try {
      const [result] = await db.execute(
        `INSERT INTO reviews (user_id, book_id, rating, comment)
         SELECT ?, ?, ?, ? FROM DUAL WHERE EXISTS (
           SELECT 1 FROM borrow_records WHERE user_id = ? AND book_id = ? AND status = 'returned'
         )`, [userId, bookId, rating, comment, userId, bookId]
      )
      if (!result.affectedRows) throw new AppError('Bạn cần trả sách trước khi viết đánh giá.', 403)
      return { id: result.insertId }
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw new AppError('Bạn đã đánh giá sách này.', 409)
      throw error
    }
  })

  action('put', '/reviews/:id', async (id, userId, body) => {
    const { rating, comment } = reviewInput(body)
    const [result] = await db.execute(
      'UPDATE reviews SET rating = ?, comment = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?',
      [rating, comment, id, userId]
    )
    if (!result.affectedRows) throw new AppError('Không tìm thấy đánh giá của bạn.', 404)
    return { id }
  })

  action('delete', '/reviews/:id', async (id, userId) => {
    const [result] = await db.execute('DELETE FROM reviews WHERE id = ? AND user_id = ?', [id, userId])
    if (!result.affectedRows) throw new AppError('Không tìm thấy đánh giá của bạn.', 404)
    return { id }
  })
  return router
}
