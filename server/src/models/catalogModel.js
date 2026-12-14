import { MAX_ACTIVE_LOANS } from '../config/loanPolicy.js'
import { pool } from '../config/db.js'

const ENRICHED_BOOK_SELECT = `
  SELECT
    b.id, b.title, b.isbn, b.author_id, b.category_id,
    b.publisher, b.publish_year, b.description, b.cover_url,
    b.created_at, b.updated_at,
    a.name AS author_name,
    a.bio AS author_bio,
    c.name AS category_name,
    COALESCE(bc.total_copies, 0) AS total_copies,
    COALESCE(bc.available_copies, 0) AS available_copies,
    COALESCE(bc.borrowed_copies, 0) AS borrowed_copies,
    COALESCE(rv.avg_rating, 0) AS avg_rating,
    COALESCE(rv.review_count, 0) AS review_count
  FROM books b
  INNER JOIN authors a ON a.id = b.author_id
  INNER JOIN categories c ON c.id = b.category_id
  LEFT JOIN (
    SELECT
      book_id,
      COUNT(*) AS total_copies,
      SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_copies,
      SUM(CASE WHEN status = 'borrowed' THEN 1 ELSE 0 END) AS borrowed_copies
    FROM book_copies
    GROUP BY book_id
  ) bc ON bc.book_id = b.id
  LEFT JOIN (
    SELECT
      book_id,
      AVG(rating) AS avg_rating,
      COUNT(*) AS review_count
    FROM reviews
    WHERE status = 'visible'
    GROUP BY book_id
  ) rv ON rv.book_id = b.id
`

const SORT_ORDER_SQL = {
  newest: 'b.created_at DESC, b.id DESC',
  title_asc: 'b.title ASC, b.id ASC',
  title_desc: 'b.title DESC, b.id DESC',
  rating_desc: 'avg_rating DESC, review_count DESC, b.id DESC',
  available_desc: 'available_copies DESC, b.id DESC',
}

function formatBookRow(row) {
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    isbn: row.isbn,
    author_id: row.author_id,
    category_id: row.category_id,
    publisher: row.publisher,
    publish_year: row.publish_year,
    description: row.description,
    cover_url: row.cover_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
    author_name: row.author_name,
    author_bio: row.author_bio,
    category_name: row.category_name,
    total_copies: Number(row.total_copies || 0),
    available_copies: Number(row.available_copies || 0),
    borrowed_copies: Number(row.borrowed_copies || 0),
    avg_rating:
      row.avg_rating !== null && row.avg_rating !== undefined
        ? Number(Number(row.avg_rating).toFixed(1))
        : 0,
    review_count: Number(row.review_count || 0),
  }
}

/**
 * Creates a read-only catalog repository bound to a MySQL connection pool.
 */
export function createCatalogModel(dbPool = pool) {
  return {
    async listCategories() {
      const [rows] = await dbPool.execute(
        `SELECT c.id, c.name, c.description, COUNT(b.id) AS book_count
         FROM categories c
         LEFT JOIN books b ON b.category_id = c.id
         GROUP BY c.id, c.name, c.description
         ORDER BY c.name ASC`
      )
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        description: row.description,
        book_count: Number(row.book_count || 0),
      }))
    },

    async listAuthors() {
      const [rows] = await dbPool.execute(
        `SELECT a.id, a.name, a.bio, COUNT(b.id) AS book_count
         FROM authors a
         LEFT JOIN books b ON b.author_id = a.id
         GROUP BY a.id, a.name, a.bio
         ORDER BY a.name ASC`
      )
      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        bio: row.bio,
        book_count: Number(row.book_count || 0),
      }))
    },

    async listBooks({ search = '', categoryId = null, availability = '', sort = 'newest' } = {}) {
      const where = []
      const params = []

      if (search) {
        const pattern = `%${search.toLowerCase()}%`
        where.push("(LOWER(b.title) LIKE ? OR LOWER(a.name) LIKE ? OR LOWER(COALESCE(b.isbn, '')) LIKE ?)")
        params.push(pattern, pattern, pattern)
      }

      if (categoryId) {
        where.push('b.category_id = ?')
        params.push(categoryId)
      }

      if (availability === 'available') {
        where.push('COALESCE(bc.available_copies, 0) > 0')
      } else if (availability === 'out') {
        where.push('COALESCE(bc.available_copies, 0) = 0')
      }

      const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
      const orderBy = SORT_ORDER_SQL[sort] || SORT_ORDER_SQL.newest

      const [rows] = await dbPool.execute(
        `${ENRICHED_BOOK_SELECT}
         ${whereClause}
         ORDER BY ${orderBy}`,
        params
      )

      return rows.map(formatBookRow)
    },

    async findBookById(bookId) {
      const [rows] = await dbPool.execute(
        `${ENRICHED_BOOK_SELECT}
         WHERE b.id = ?
         LIMIT 1`,
        [bookId]
      )
      return formatBookRow(rows[0])
    },

    async listBookCopies(bookId) {
      const [rows] = await dbPool.execute(
        `SELECT id, book_id, barcode, status, condition_note, created_at, updated_at
         FROM book_copies
         WHERE book_id = ?
         ORDER BY id ASC`,
        [bookId]
      )
      return rows
    },

    async listVisibleReviews(bookId) {
      const [rows] = await dbPool.execute(
        `SELECT r.id, r.user_id, r.book_id, r.rating, r.comment, r.status,
                r.moderated_by, r.moderation_reason, r.created_at, r.updated_at,
                u.full_name AS user_name
         FROM reviews r
         INNER JOIN users u ON u.id = r.user_id
         WHERE r.book_id = ? AND r.status = 'visible'
         ORDER BY r.created_at DESC, r.id DESC`,
        [bookId]
      )
      return rows
    },

    async getMemberBookContext(userId, bookId) {
      const [[summaryRows], [activeBookRows], [returnedRows], [myReviewRows]] = await Promise.all([
        dbPool.execute(
          `SELECT
             COUNT(*) AS active_count,
             SUM(CASE WHEN status = 'borrowing' AND due_date < CURDATE() THEN 1 ELSE 0 END) AS overdue_count
           FROM borrow_records
           WHERE user_id = ? AND status IN ('pending', 'reserved', 'borrowing')`,
          [userId]
        ),
        dbPool.execute(
          `SELECT id, user_id, book_id, copy_id, status, request_date, approved_date, due_date, return_date, reject_reason
           FROM borrow_records
           WHERE user_id = ? AND book_id = ? AND status IN ('pending', 'reserved', 'borrowing')
           LIMIT 1`,
          [userId, bookId]
        ),
        dbPool.execute(
          `SELECT 1
           FROM borrow_records
           WHERE user_id = ? AND book_id = ? AND status = 'returned'
           LIMIT 1`,
          [userId, bookId]
        ),
        dbPool.execute(
          `SELECT r.id, r.user_id, r.book_id, r.rating, r.comment, r.status,
                  r.moderated_by, r.moderation_reason, r.created_at, r.updated_at,
                  u.full_name AS user_name
           FROM reviews r
           INNER JOIN users u ON u.id = r.user_id
           WHERE r.user_id = ? AND r.book_id = ?
           LIMIT 1`,
          [userId, bookId]
        ),
      ])

      const summaryRow = summaryRows[0]
      return {
        activeLoansCount: Number(summaryRow?.active_count || 0),
        maxActiveLoans: MAX_ACTIVE_LOANS,
        hasOverdue: Number(summaryRow?.overdue_count || 0) > 0,
        activeLoanForBook: activeBookRows[0] || null,
        canReview: returnedRows.length > 0,
        myReview: myReviewRows[0] || null,
      }
    },
  }
}

const defaultCatalogModel = createCatalogModel(pool)
export default defaultCatalogModel
