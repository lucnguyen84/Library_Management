import { MAX_ACTIVE_LOANS } from '../config/loanPolicy.js'
import { Router } from 'express'
import { pool } from '../config/db.js'
import { authorize } from '../middlewares/authMiddleware.js'
import { AppError } from '../utils/appError.js'

const overdue = "COALESCE(r.status = 'borrowing' AND r.due_date < CURRENT_DATE, 0)"
const loans = `
  SELECT r.*, DATE_FORMAT(r.due_date, '%Y-%m-%d') AS due_date,
         u.full_name AS user_name, u.phone AS reader_phone, u.email AS user_email, b.title AS book_title,
         a.name AS book_author, b.cover_url AS book_cover_url, c.barcode AS copy_barcode,
         c.status AS copy_status, p.full_name AS processed_by_name, ${overdue} AS is_overdue
  FROM borrow_records r JOIN users u ON u.id = r.user_id
  JOIN books b ON b.id = r.book_id JOIN authors a ON a.id = b.author_id
  LEFT JOIN book_copies c ON c.id = r.copy_id LEFT JOIN users p ON p.id = r.processed_by
`
const users = 'u.id, u.full_name, u.email, u.phone, u.role, u.status, u.created_at, u.updated_at'

async function query(sql, values = []) {
  const [rows] = await pool.execute(sql, values)
  return rows
}

function matches(search, ...fields) {
  return fields.some(field => String(field ?? '').toLowerCase().includes(search))
}

function filterLoans(rows, { status, search = '' }) {
  const needle = String(search).trim().toLowerCase()
  return rows.filter(row =>
    (!status || (status === 'overdue' ? row.is_overdue : row.status === status)) &&
    matches(needle, row.book_title, row.user_name, row.user_email, row.copy_barcode)
  )
}

export function createLibraryReadRouter(authenticate) {
  const router = Router()
  const staff = authorize('librarian', 'admin')

  router.post('/borrows', authenticate, authorize('member'), async (req, res, next) => {
    let connection
    try {
      const { book_id, pickup_date, reader_note = '' } = req.body || {}
      const date = new Date(pickup_date + 'T00:00:00Z')
      if (!Number.isSafeInteger(book_id) || book_id < 1 ||
          typeof pickup_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(pickup_date) ||
          !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== pickup_date) {
        throw new AppError('Vui lòng chọn sách và ngày lấy hợp lệ.', 400)
      }
      if (typeof reader_note !== 'string' || reader_note.length > 500) {
        throw new AppError('Ghi chú tối đa 500 ký tự.', 400)
      }
      connection = await pool.getConnection()
      await connection.beginTransaction()
      const userId = req.auth.userId
      await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [userId])
      const [[{ past }]] = await connection.execute('SELECT DATE(?) < CURRENT_DATE AS past', [pickup_date])
      if (past) throw new AppError('Ngày lấy sách phải từ hôm nay trở đi.', 400)
      const [active] = await connection.execute(
        `SELECT book_id, status = 'borrowing' AND due_date < CURRENT_DATE AS overdue
         FROM borrow_records WHERE user_id = ? AND status IN ('pending','reserved','borrowing')`, [userId])
      if (active.some(row => row.book_id === book_id)) throw new AppError('Bạn đã có phiếu cho sách này.', 409)
      if (active.some(row => row.overdue)) throw new AppError('Bạn đang có sách quá hạn.', 409)
      if (active.length >= MAX_ACTIVE_LOANS) throw new AppError(`Bạn đã đạt giới hạn ${MAX_ACTIVE_LOANS} phiếu mượn.`, 409)
      const [copies] = await connection.execute(
        "SELECT id FROM book_copies WHERE book_id = ? AND status = 'available' LIMIT 1 FOR UPDATE", [book_id])
      if (!copies.length) throw new AppError('Hiện chưa có bản sách sẵn sàng.', 409)
      const [result] = await connection.execute(
        'INSERT INTO borrow_records (user_id, book_id, pickup_date, reader_note) VALUES (?, ?, ?, ?)',
        [userId, book_id, pickup_date, reader_note.trim() || null])
      await connection.commit()
      res.status(201).json({ id: result.insertId, status: 'pending' })
    } catch (error) {
      if (connection) await connection.rollback()
      if (error.code === 'ER_BAD_FIELD_ERROR' && /pickup_date|reader_note/.test(error.message)) {
        next(new AppError('Thư viện đang cập nhật cơ sở dữ liệu cho phiếu mượn. Vui lòng thử lại sau.', 503))
      } else {
        next(error)
      }
    } finally {
      connection?.release()
    }
  })

  function read(path, roleCheck, handler) {
    router.get(path, authenticate, roleCheck, async (req, res, next) => {
      try {
        res.json(await handler(req))
      } catch (error) {
        next(error)
      }
    })
  }

  async function getCopies(bookId, status) {
    return query(`
      SELECT c.*, b.title AS book_title
      FROM book_copies c JOIN books b ON b.id = c.book_id
      WHERE (? IS NULL OR c.book_id = ?) AND (? IS NULL OR c.status = ?)
      ORDER BY c.id DESC
    `, [bookId, bookId, status, status])
  }

  read('/copies', staff, async ({ query: filters }) => ({
    items: await getCopies(filters.book_id ? Number(filters.book_id) || -1 : null,
      typeof filters.status === 'string' && filters.status ? filters.status : null),
  }))

  read('/books/:id/copies', staff, async ({ params }) => {
    const bookId = Number(params.id)
    if (!Number.isSafeInteger(bookId) || bookId < 1 ||
        !(await query('SELECT id FROM books WHERE id = ?', [bookId])).length) {
      throw new AppError('Không tìm thấy đầu sách.', 404)
    }
    return { items: await getCopies(bookId, null) }
  })

  read('/borrows/me', authorize('member'), async ({ auth, query: filters }) => {
    const rows = await query(loans + 'WHERE r.user_id = ? ORDER BY r.request_date DESC, r.id DESC', [auth.userId])
    return {
      items: filterLoans(rows, filters),
      summary: {
        activeCount: rows.filter(row => ['pending', 'reserved', 'borrowing'].includes(row.status)).length,
        overdueCount: rows.filter(row => row.is_overdue).length,
        maxActive: MAX_ACTIVE_LOANS,
      },
    }
  })

  read('/borrows', staff, async ({ query: filters }) => ({
    items: filterLoans(await query(loans + (filters.status === 'pending'
      ? 'ORDER BY r.request_date, r.id' : 'ORDER BY r.request_date DESC, r.id DESC')), filters),
  }))

  read('/users', staff, async ({ auth, query: filters }) => {
    const role = auth.role === 'librarian' ? 'member' : filters.role
    const rows = await query(`
      SELECT ${users}, COUNT(r.id) AS total_loans,
             COUNT(CASE WHEN r.status IN ('pending', 'reserved', 'borrowing') THEN 1 END) AS active_loans,
             COUNT(CASE WHEN ${overdue} THEN 1 END) AS overdue_loans
      FROM users u LEFT JOIN borrow_records r ON r.user_id = u.id
      GROUP BY u.id ORDER BY u.created_at DESC, u.id DESC
    `)
    const search = String(filters.search ?? '').trim().toLowerCase()
    return { items: rows.filter(row => (!role || row.role === role) &&
      (!filters.status || row.status === filters.status) &&
      matches(search, row.full_name, row.email, row.phone)) }
  })

  read('/reviews', authorize('librarian'), async ({ query: filters }) => {
    const rows = await query(`
      SELECT r.*, u.full_name AS user_name, b.title AS book_title, m.full_name AS moderated_by_name
      FROM reviews r JOIN users u ON u.id = r.user_id JOIN books b ON b.id = r.book_id
      LEFT JOIN users m ON m.id = r.moderated_by
      ORDER BY r.created_at DESC, r.id DESC
    `)
    const search = String(filters.search ?? '').trim().toLowerCase()
    return { items: rows.filter(row => (!filters.status || row.status === filters.status) &&
      matches(search, row.book_title, row.user_name, row.comment)) }
  })

  read('/stats/overview', staff, async ({ auth }) => {
    const [[totals], [copies], categoryDistribution, overdueRecords] = await Promise.all([
      query(`SELECT (SELECT COUNT(*) FROM books) AS totalBooks,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pendingCount,
        COUNT(CASE WHEN status = 'borrowing' THEN 1 END) AS borrowingCount,
        COUNT(CASE WHEN status = 'returned' THEN 1 END) AS returnedCount,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) AS rejectedCount FROM borrow_records`),
      query(`SELECT COUNT(*) AS total,
        COUNT(CASE WHEN status = 'available' THEN 1 END) AS available,
        COUNT(CASE WHEN status = 'reserved' THEN 1 END) AS reserved,
        COUNT(CASE WHEN status = 'borrowed' THEN 1 END) AS borrowed,
        COUNT(CASE WHEN status = 'damaged' THEN 1 END) AS damaged,
        COUNT(CASE WHEN status = 'lost' THEN 1 END) AS lost FROM book_copies`),
      query(`SELECT c.id, c.name, COUNT(DISTINCT b.id) AS bookCount, COUNT(r.id) AS borrowCount
        FROM categories c LEFT JOIN books b ON b.category_id = c.id
        LEFT JOIN borrow_records r ON r.book_id = b.id GROUP BY c.id ORDER BY c.name`),
      query(loans + `WHERE ${overdue} ORDER BY r.due_date, r.id`),
    ])
    const operations = { ...totals, copyBreakdown: copies, categoryDistribution,
      overdueCount: overdueRecords.length, overdueRecords }
    if (auth.role !== 'admin') return { operations, accounts: null }

    const [[counts], recentUsers] = await Promise.all([
      query(`SELECT COUNT(*) AS totalUsers,
        COUNT(CASE WHEN role = 'member' THEN 1 END) AS member,
        COUNT(CASE WHEN role = 'librarian' THEN 1 END) AS librarian,
        COUNT(CASE WHEN role = 'admin' THEN 1 END) AS admin,
        COUNT(CASE WHEN status = 'active' THEN 1 END) AS activeUsers,
        COUNT(CASE WHEN status = 'locked' THEN 1 END) AS lockedUsers,
        COUNT(CASE WHEN created_at >= NOW() - INTERVAL 30 DAY THEN 1 END) AS newLast30Days
        FROM users`),
      query(`SELECT ${users} FROM users u ORDER BY u.created_at DESC, u.id DESC LIMIT 5`),
    ])
    const { member, librarian, admin, ...totalsByStatus } = counts
    return { operations, accounts: { ...totalsByStatus, byRole: { member, librarian, admin }, recentUsers } }
  })

  return router
}
