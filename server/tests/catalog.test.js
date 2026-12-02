import { afterEach, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { createApp } from '../src/app.js'
import { signAccessToken } from '../src/utils/jwt.js'

const TEST_JWT_SECRET = 'test-secret-for-catalog-suite-at-least-32-chars'

function createFakeUserModel() {
  const rows = [
    {
      id: 1,
      full_name: 'Member One',
      email: 'member@library.local',
      password_hash: '$2a$10$hash',
      phone: null,
      role: 'member',
      status: 'active',
    },
    {
      id: 2,
      full_name: 'Librarian One',
      email: 'librarian@library.local',
      password_hash: '$2a$10$hash',
      phone: null,
      role: 'librarian',
      status: 'active',
    },
  ]

  return {
    async findById(id) {
      return rows.find((u) => u.id === Number(id)) || null
    },
    async findByEmail(email) {
      return rows.find((u) => u.email === email) || null
    },
  }
}

function createFakeCatalogModel() {
  const categories = [
    { id: 1, name: 'Văn học', description: null, book_count: 1 },
    { id: 2, name: 'Khoa học', description: null, book_count: 1 },
  ]
  const authors = [
    { id: 1, name: 'Tô Hoài', bio: null, book_count: 1 },
    { id: 2, name: 'Stephen Hawking', bio: null, book_count: 1 },
  ]
  const books = [
    {
      id: 1,
      title: 'Dế Mèn phiêu lưu ký',
      isbn: null,
      author_id: 1,
      category_id: 1,
      publisher: null,
      publish_year: null,
      description: null,
      cover_url: null,
      created_at: '2026-12-01T00:00:00.000Z',
      updated_at: '2026-12-01T00:00:00.000Z',
      author_name: 'Tô Hoài',
      author_bio: null,
      category_name: 'Văn học',
      total_copies: 2,
      available_copies: 2,
      borrowed_copies: 0,
      avg_rating: 5,
      review_count: 1,
    },
    {
      id: 2,
      title: 'Lược sử thời gian',
      isbn: null,
      author_id: 2,
      category_id: 2,
      publisher: null,
      publish_year: null,
      description: null,
      cover_url: null,
      created_at: '2026-12-02T00:00:00.000Z',
      updated_at: '2026-12-02T00:00:00.000Z',
      author_name: 'Stephen Hawking',
      author_bio: null,
      category_name: 'Khoa học',
      total_copies: 1,
      available_copies: 0,
      borrowed_copies: 1,
      avg_rating: 0,
      review_count: 0,
    },
  ]

  let lastListBooksArgs = null

  return {
    getLastListBooksArgs: () => lastListBooksArgs,
    async listCategories() {
      return categories
    },
    async listAuthors() {
      return authors
    },
    async listBooks(args) {
      lastListBooksArgs = args
      let items = [...books]
      if (args.search) {
        const q = args.search.toLowerCase()
        items = items.filter(
          (b) => b.title.toLowerCase().includes(q) || b.author_name.toLowerCase().includes(q)
        )
      }
      if (args.categoryId) {
        items = items.filter((b) => b.category_id === args.categoryId)
      }
      if (args.availability === 'available') {
        items = items.filter((b) => b.available_copies > 0)
      } else if (args.availability === 'out') {
        items = items.filter((b) => b.available_copies === 0)
      }
      return items
    },
    async findBookById(bookId) {
      return books.find((b) => b.id === bookId) || null
    },
    async listBookCopies(bookId) {
      if (bookId === 1) {
        return [
          { id: 1, book_id: 1, barcode: 'VH-001', status: 'available', condition_note: null },
          { id: 2, book_id: 1, barcode: 'VH-002', status: 'available', condition_note: null },
        ]
      }
      return []
    },
    async listVisibleReviews(bookId) {
      if (bookId === 1) {
        return [
          {
            id: 1,
            user_id: 1,
            book_id: 1,
            rating: 5,
            comment: 'Câu chuyện dễ đọc và giàu hình ảnh.',
            status: 'visible',
            user_name: 'Member One',
          },
        ]
      }
      return []
    },
    async getMemberBookContext(userId, bookId) {
      return {
        activeLoansCount: 1,
        maxActiveLoans: 3,
        hasOverdue: false,
        activeLoanForBook: null,
        canReview: userId === 1 && bookId === 1,
        myReview: null,
      }
    },
  }
}

async function requestJson(baseUrl, path, { token } = {}) {
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${baseUrl}${path}`, { headers })
  const data = await res.json()
  return { status: res.status, data }
}

describe('Catalog API (/api/books, /api/categories, /api/authors)', () => {
  let server
  let baseUrl
  let catalogModel
  let userModel

  beforeEach(async () => {
    userModel = createFakeUserModel()
    catalogModel = createFakeCatalogModel()

    const app = createApp({
      userModel,
      catalogModel,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    })

    server = http.createServer(app)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}`
  })

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('GET /api/categories and GET /api/authors return items list', async () => {
    const cats = await requestJson(baseUrl, '/api/categories')
    assert.equal(cats.status, 200)
    assert.equal(cats.data.items.length, 2)
    assert.equal(cats.data.items[0].name, 'Văn học')

    const authors = await requestJson(baseUrl, '/api/authors')
    assert.equal(authors.status, 200)
    assert.equal(authors.data.items.length, 2)
    assert.equal(authors.data.items[0].name, 'Tô Hoài')
  })

  it('GET /api/books forwards filters/sort and validates query parameters', async () => {
    const res = await requestJson(
      baseUrl,
      '/api/books?search=D%E1%BA%BF&category_id=1&availability=available&sort=title_asc'
    )
    assert.equal(res.status, 200)
    assert.equal(res.data.total, 1)
    assert.equal(res.data.items[0].title, 'Dế Mèn phiêu lưu ký')
    assert.deepEqual(catalogModel.getLastListBooksArgs(), {
      search: 'Dế',
      categoryId: 1,
      availability: 'available',
      sort: 'title_asc',
    })

    const badCat = await requestJson(baseUrl, '/api/books?category_id=abc')
    assert.equal(badCat.status, 400)

    const badAvail = await requestJson(baseUrl, '/api/books?availability=invalid')
    assert.equal(badAvail.status, 400)
  })

  it('GET /api/books/:id adapts response for Guest, Member, Librarian, and stale tokens', async () => {
    const guest = await requestJson(baseUrl, '/api/books/1')
    assert.equal(guest.status, 200)
    assert.equal(guest.data.item.title, 'Dế Mèn phiêu lưu ký')
    assert.equal(guest.data.reviews.length, 1)
    assert.deepEqual(guest.data.copies, [])
    assert.equal(guest.data.memberContext, null)

    const staleToken = await requestJson(baseUrl, '/api/books/1', { token: 'invalid.jwt.token' })
    assert.equal(staleToken.status, 200)
    assert.equal(staleToken.data.memberContext, null)

    const memberToken = signAccessToken({ id: 1, role: 'member' }, TEST_JWT_SECRET, '1h')
    const memberRes = await requestJson(baseUrl, '/api/books/1', { token: memberToken })
    assert.equal(memberRes.status, 200)
    assert.deepEqual(memberRes.data.copies, [])
    assert.equal(memberRes.data.memberContext.canReview, true)
    assert.equal(memberRes.data.memberContext.maxActiveLoans, 3)

    const librarianToken = signAccessToken({ id: 2, role: 'librarian' }, TEST_JWT_SECRET, '1h')
    const staffRes = await requestJson(baseUrl, '/api/books/1', { token: librarianToken })
    assert.equal(staffRes.status, 200)
    assert.equal(staffRes.data.copies.length, 2)
    assert.equal(staffRes.data.memberContext, null)
  })

  it('GET /api/books/:id returns 404 for missing book and 400 for invalid id', async () => {
    const missing = await requestJson(baseUrl, '/api/books/999')
    assert.equal(missing.status, 404)

    const invalid = await requestJson(baseUrl, '/api/books/abc')
    assert.equal(invalid.status, 400)
  })
})
