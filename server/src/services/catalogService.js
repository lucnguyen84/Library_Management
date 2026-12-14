import defaultCatalogModel from '../models/catalogModel.js'
import { AppError } from '../utils/appError.js'

const VALID_AVAILABILITY = new Set(['', 'available', 'out'])
const VALID_SORTS = new Set(['newest', 'title_asc', 'title_desc', 'rating_desc', 'available_desc'])

/**
 * Creates the catalog service for books, categories, authors, and book details.
 */
export function createCatalogService({ catalogModel = defaultCatalogModel } = {}) {
  return {
    async getCategories() {
      const items = await catalogModel.listCategories()
      return { items }
    },

    async getAuthors() {
      const items = await catalogModel.listAuthors()
      return { items }
    },

    async getBooks(query = {}) {
      const search = typeof query.search === 'string' ? query.search.trim() : ''

      let categoryId = null
      if (query.category_id !== undefined && query.category_id !== null && query.category_id !== '') {
        const rawCat = String(query.category_id).trim()
        if (!/^\d+$/.test(rawCat) || Number(rawCat) <= 0) {
          throw new AppError('Thể loại lọc không hợp lệ.', 400)
        }
        categoryId = Number(rawCat)
      }

      const availability =
        typeof query.availability === 'string' ? query.availability.trim() : ''
      if (!VALID_AVAILABILITY.has(availability)) {
        throw new AppError('Trạng thái lọc không hợp lệ.', 400)
      }

      const rawSort = typeof query.sort === 'string' ? query.sort.trim() : 'newest'
      const sort = VALID_SORTS.has(rawSort) ? rawSort : 'newest'

      const items = await catalogModel.listBooks({
        search,
        categoryId,
        availability,
        sort,
      })

      return { items, total: items.length }
    },

    async getBookDetail(rawId, currentUser = null) {
      const idStr = String(rawId ?? '').trim()
      if (!/^\d+$/.test(idStr) || Number(idStr) <= 0) {
        throw new AppError('Mã đầu sách không hợp lệ.', 400)
      }
      const bookId = Number(idStr)

      const book = await catalogModel.findBookById(bookId)
      if (!book) {
        throw new AppError('Không tìm thấy đầu sách này.', 404)
      }

      const isStaff = Boolean(currentUser && ['librarian', 'admin'].includes(currentUser.role))
      const isMember = Boolean(currentUser && currentUser.role === 'member')

      const [reviews, copies, memberContext] = await Promise.all([
        catalogModel.listVisibleReviews(bookId),
        isStaff ? catalogModel.listBookCopies(bookId) : Promise.resolve([]),
        isMember ? catalogModel.getMemberBookContext(currentUser.id, bookId) : Promise.resolve(null),
      ])

      return {
        item: book,
        copies,
        reviews,
        memberContext,
      }
    },
  }
}
