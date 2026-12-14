import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link, useSearchParams } from 'react-router-dom'
import { MagnifyingGlass, FunnelSimple, CheckCircle, XCircle, Plus } from '@phosphor-icons/react'
import { bookService } from '../services/bookService'
import { useAuth } from '../context/AuthContext'
import BookCover from '../components/ui/BookCover'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { StarRatingDisplay } from '../components/ui/StarRating'
import { BookGridSkeleton, EmptyState, ErrorState } from '../components/ui/StateViews'

export default function CatalogPage() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const search = searchParams.get('q') || ''
  const categoryId = searchParams.get('category') || ''
  const availability = searchParams.get('availability') || ''
  const sort = searchParams.get('sort') || 'newest'

  const [searchInput, setSearchInput] = useState(search)
  const [categories, setCategories] = useState([])
  const [books, setBooks] = useState([])
  const list = usePagination(books, [search, categoryId, availability, sort], 8)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    bookService
      .getCategories()
      .then((res) => setCategories(res.items || []))
      .catch(() => {})
  }, [])

  // Debounce search query into URL params
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        const next = new URLSearchParams(searchParams)
        if (searchInput.trim()) next.set('q', searchInput.trim())
        else next.delete('q')
        setSearchParams(next, { replace: true })
      }
    }, 240)
    return () => clearTimeout(timer)
  }, [searchInput, search, searchParams, setSearchParams])

  const loadBooks = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await bookService.getBooks({
        search,
        category_id: categoryId,
        availability,
        sort,
      })
      setBooks(res.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh mục sách.')
    } finally {
      setLoading(false)
    }
  }, [search, categoryId, availability, sort])

  useEffect(() => {
    loadBooks()
  }, [loadBooks])

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  const clearFilters = () => {
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  const hasActiveFilters = Boolean(search || categoryId || availability || sort !== 'newest')

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Danh mục thư viện</div>
          <h1>Tra cứu đầu sách</h1>
          
        </div>
        <div className="page-header__actions">
          {user?.role === 'librarian' ? (
            <Link to="/librarian/inventory" className="btn btn--primary">
              <Plus size={16} aria-hidden="true" />
              Quản lý kho sách
            </Link>
          ) : null}
          {user?.role === 'member' ? (
            <Link to="/my-borrows" className="btn btn--secondary">
              Xem phiếu mượn của tôi
            </Link>
          ) : null}
        </div>
      </section>

      <section className="toolbar" aria-label="Tìm kiếm và lọc danh mục sách">
        <div className="toolbar__search">
          <MagnifyingGlass size={18} className="toolbar__search-icon" aria-hidden="true" />
          <label htmlFor="catalog-search" className="sr-only">
            Tìm sách theo tên, tác giả hoặc ISBN
          </label>
          <input
            id="catalog-search"
            type="search"
            className="field__input"
            placeholder="Tìm theo tên sách, tác giả, ISBN..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="toolbar__select">
          <label htmlFor="catalog-category" className="sr-only">
            Lọc theo thể loại
          </label>
          <select
            id="catalog-category"
            className="field__select"
            value={categoryId}
            onChange={(e) => updateFilter('category', e.target.value)}
          >
            <option value="">Tất cả thể loại</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar__select">
          <label htmlFor="catalog-availability" className="sr-only">
            Lọc theo tình trạng sách
          </label>
          <select
            id="catalog-availability"
            className="field__select"
            value={availability}
            onChange={(e) => updateFilter('availability', e.target.value)}
          >
            <option value="">Mọi tình trạng</option>
            <option value="available">Còn bản sẵn sàng</option>
            <option value="out">Tạm hết bản sẵn</option>
          </select>
        </div>

        <div className="toolbar__select">
          <label htmlFor="catalog-sort" className="sr-only">
            Sắp xếp danh sách
          </label>
          <select
            id="catalog-sort"
            className="field__select"
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="newest">Mới nhập gần đây</option>
            <option value="title_asc">Tên sách (A → Z)</option>
            <option value="title_desc">Tên sách (Z → A)</option>
            <option value="rating_desc">Đánh giá cao nhất</option>
            <option value="available_desc">Nhiều bản còn nhất</option>
          </select>
        </div>

        {hasActiveFilters ? (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <FunnelSimple size={15} aria-hidden="true" />
            Xóa bộ lọc
          </Button>
        ) : null}
      </section>

      {!loading && !error ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 'var(--space-4)',
          }}
        >
          <p className="text-sm text-muted">
            Tìm thấy <strong>{books.length}</strong> đầu sách
            {search ? (
              <>
                {' '}
                cho từ khóa <strong>“{search}”</strong>
              </>
            ) : null}
          </p>
        </div>
      ) : null}

      {loading ? (
        <BookGridSkeleton count={8} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBooks} />
      ) : books.length === 0 ? (
        <EmptyState
          title="Không tìm thấy đầu sách phù hợp"
          description="Thử điều chỉnh từ khóa tìm kiếm, chọn thể loại khác hoặc xóa bộ lọc đang áp dụng."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" onClick={clearFilters}>
                Hiển thị tất cả sách
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="books-grid">
          {list.items.map((book) => {
            const isAvailable = book.available_copies > 0
            return (
              <article key={book.id} className="book-card">
                <Link to={`/books/${book.id}`} className="book-card__cover-link">
                  <BookCover book={book} />
                </Link>
                <div className="book-card__body">
                  <div className="book-card__meta-top">
                    <span className="book-card__category">{book.category_name}</span>
                    <Badge
                      tone={isAvailable ? 'success' : 'neutral'}
                      icon={isAvailable ? <CheckCircle size={13} weight="fill" /> : <XCircle size={13} />}
                    >
                      {isAvailable ? `Còn ${book.available_copies}/${book.total_copies}` : 'Hết bản sẵn'}
                    </Badge>
                  </div>

                  <Link to={`/books/${book.id}`} className="book-card__title">
                    {book.title}
                  </Link>
                  <p className="book-card__author">{book.author_name}</p>

                  <div className="book-card__footer">
                    <StarRatingDisplay value={book.avg_rating} count={book.review_count} size={15} />
                    <Link to={`/books/${book.id}`} className="btn btn--ghost btn--sm">
                      Chi tiết
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="danh mục sách" />}
    </div>
  )
}
