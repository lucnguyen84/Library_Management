import { Router } from 'express'
import { pool } from '../config/db.js'
import { authorize } from '../middlewares/authMiddleware.js'
import { approveLoan, confirmPickup, extendLoan, returnLoan } from '../services/librarianLoans.js'
import { AppError } from '../utils/appError.js'

function positiveId(value) {
  const id = Number(value)
  if (!Number.isSafeInteger(id) || id < 1) throw new AppError('Mã không hợp lệ.', 400)
  return id
}

function text(value, label, max, required = false) {
  if (value != null && typeof value !== 'string') throw new AppError(label + ' không hợp lệ.', 400)
  const result = value?.trim() || null
  if (required && !result) throw new AppError('Vui lòng nhập ' + label + '.', 400)
  if (result && (result.length > max || Buffer.byteLength(result) > 65535)) {
    throw new AppError(label + ' quá dài.', 400)
  }
  return result
}

function copyCondition(value) {
  if (!['available', 'damaged', 'lost'].includes(value)) throw new AppError('Tình trạng bản sao không hợp lệ.', 400)
  return value
}

function bookFields(body) {
  const cover = text(body.cover_url, 'URL ảnh bìa', 255)
  const localCover = /^\/covers\/[a-z0-9-]+\.(jpg|png|webp)$/.test(cover)
  if (cover && !localCover && (!URL.canParse(cover) || !['http:', 'https:'].includes(new URL(cover).protocol))) {
    throw new AppError('URL ảnh bìa không hợp lệ.', 400)
  }
  const year = body.publish_year
  if (year != null && (!Number.isInteger(year) || year < 1000 || year > new Date().getFullYear() + 1)) {
    throw new AppError('Năm xuất bản không hợp lệ.', 400)
  }
  return {
    title: text(body.title, 'tên sách', 255, true), isbn: text(body.isbn, 'ISBN', 20),
    author_id: positiveId(body.author_id), category_id: positiveId(body.category_id),
    publisher: text(body.publisher, 'nhà xuất bản', 100), publish_year: year ?? null,
    description: text(body.description, 'mô tả', 65535), cover_url: cover,
  }
}

export function createLibrarianRouter(authenticate, db = pool) {
  const router = Router()
  function action(method, path, handler) {
    router[method](path, authenticate, authorize('librarian'), async (req, res, next) => {
      try {
        const id = req.params.id === undefined ? null : positiveId(req.params.id)
        const result = await handler(id, req.body || {}, req.auth.userId)
        res.status(method === 'post' ? 201 : 200).json(result)
      } catch (error) {
        const errors = {
          ER_DUP_ENTRY: 'ISBN, mã vạch hoặc tên thể loại đã được sử dụng.',
          ER_ROW_IS_REFERENCED_2: 'Không thể xóa vì dữ liệu đang được sử dụng trong kho hoặc lịch sử mượn.',
          ER_NO_REFERENCED_ROW_2: 'Dữ liệu liên kết không còn tồn tại. Vui lòng tải lại.',
        }
        next(errors[error.code] ? new AppError(errors[error.code], 409) : error)
      }
    })
  }

  // Table names and column names come exclusively from the definitions below.
  function catalog(table, fields) {
    action('post', '/' + table, async (_id, body) => {
      const data = fields(body)
      const keys = Object.keys(data)
      const [result] = await db.execute(
        `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, Object.values(data)
      )
      return { id: result.insertId }
    })
    action('put', '/' + table + '/:id', async (id, body) => {
      const data = fields(body)
      const assignments = Object.keys(data).map(key => key + ' = ?').join(', ')
      const [result] = await db.execute(`UPDATE ${table} SET ${assignments} WHERE id = ?`, [...Object.values(data), id])
      if (!result.affectedRows) throw new AppError('Không tìm thấy bản ghi.', 404)
      return { id }
    })
    action('delete', '/' + table + '/:id', async id => {
      const [result] = await db.execute(`DELETE FROM ${table} WHERE id = ?`, [id])
      if (!result.affectedRows) throw new AppError('Không tìm thấy bản ghi.', 404)
      return { id }
    })
  }
  catalog('books', bookFields)
  catalog('authors', body => ({ name: text(body.name, 'tên tác giả', 100, true), bio: text(body.bio, 'tiểu sử', 65535) }))
  catalog('categories', body => ({ name: text(body.name, 'tên thể loại', 100, true), description: text(body.description, 'mô tả', 65535) }))

  action('post', '/books/:id/copies', async (id, body) => {
    const barcode = text(body.barcode, 'mã vạch', 50, true)
    const [result] = await db.execute('INSERT INTO book_copies (book_id, barcode, condition_note) VALUES (?, ?, ?)',
      [id, barcode, text(body.condition_note, 'ghi chú', 255)])
    return { id: result.insertId }
  })
  action('patch', '/copies/:id', async (id, body) => {
    const note = text(body.condition_note, 'ghi chú', 255)
    const status = body.status === undefined ? null : copyCondition(body.status)
    const [result] = await db.execute(
      `UPDATE book_copies SET condition_note = IF(?, ?, condition_note), status = COALESCE(?, status)
       WHERE id = ? AND (? IS NULL OR status NOT IN ('reserved','borrowed'))`,
      [body.condition_note !== undefined, note, status, id, status]
    )
    if (!result.affectedRows) throw new AppError('Bản sao không tồn tại hoặc đang cho mượn.', 409)
    return { id }
  })
  action('patch', '/borrows/:id/approve', (id, body, staffId) =>
    approveLoan(db, id, staffId, positiveId(body.copy_id)))
  action('patch', '/borrows/:id/pickup', (id, body, staffId) =>
    confirmPickup(db, id, staffId, text(body.phone, 'số điện thoại', 20, false), text(body.address, 'địa chỉ', 255, true)))
  action('patch', '/borrows/:id/extend', (id, body, staffId) =>
    extendLoan(db, id, staffId, body.due_date))
  action('patch', '/borrows/:id/return', (id, body, staffId) =>
    returnLoan(db, id, staffId, copyCondition(body.copy_status), text(body.condition_note, 'ghi chú', 255),
      text(body.staff_note, 'ghi chú gửi bạn đọc', 255)))
  action('patch', '/borrows/:id/reject', async (id, body, staffId) => {
    const reason = text(body.reject_reason, 'lý do từ chối', 255, true)
    const [result] = await db.execute(
      "UPDATE borrow_records SET status = 'rejected', reject_reason = ?, processed_by = ? WHERE id = ? AND status = 'pending'",
      [reason, staffId, id]
    )
    if (!result.affectedRows) throw new AppError('Chỉ có thể từ chối phiếu đang chờ duyệt.', 409)
    return { id }
  })
  action('patch', '/reviews/:id/moderate', async (id, body, staffId) => {
    if (!['visible', 'hidden'].includes(body.status)) throw new AppError('Trạng thái đánh giá không hợp lệ.', 400)
    const reason = text(body.moderation_reason, 'lý do kiểm duyệt', 255, true)
    const [result] = await db.execute(
      'UPDATE reviews SET status = ?, moderation_reason = ?, moderated_by = ? WHERE id = ?',
      [body.status, reason, staffId, id]
    )
    if (!result.affectedRows) throw new AppError('Không tìm thấy đánh giá.', 404)
    return { id }
  })
  return router
}
