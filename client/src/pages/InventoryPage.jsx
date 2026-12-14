import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link } from 'react-router-dom'
import {
  Plus,
  PencilSimple,
  Trash,
  Barcode,
  MagnifyingGlass,
  Books,
  Users,
  Tag,
} from '@phosphor-icons/react'
import { bookService } from '../services/bookService'
import { useToast } from '../context/ToastContext'
import { COPY_STATUS_META } from '../utils/formatters'
import { validateRequired, validateUrl, validateYear, hasErrors } from '../utils/validators'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'
import BookCover from '../components/ui/BookCover'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

const EMPTY_BOOK = {
  title: '',
  isbn: '',
  author_id: '',
  category_id: '',
  publisher: '',
  publish_year: '',
  cover_url: '',
  description: '',
}

export default function InventoryPage() {
  const toast = useToast()
  const [activeTab, setActiveTab] = useState('books')

  const [books, setBooks] = useState([])
  const [copies, setCopies] = useState([])
  const [authors, setAuthors] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filters
  const [bookSearch, setBookSearch] = useState('')
  const [copyBookFilter, setCopyBookFilter] = useState('')
  const [copyStatusFilter, setCopyStatusFilter] = useState('')

  // Book Modal
  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [editingBook, setEditingBook] = useState(null)
  const [bookForm, setBookForm] = useState(EMPTY_BOOK)
  const [bookErrors, setBookErrors] = useState({})
  const [busy, setBusy] = useState(false)

  // Copy Modal (create or edit)
  const [copyModalOpen, setCopyModalOpen] = useState(false)
  const [editingCopy, setEditingCopy] = useState(null)
  const [copyForm, setCopyForm] = useState({ book_id: '', barcode: '', status: 'available', condition_note: '' })
  const [copyErrors, setCopyErrors] = useState({})

  // Author Modal
  const [authorModalOpen, setAuthorModalOpen] = useState(false)
  const [editingAuthor, setEditingAuthor] = useState(null)
  const [authorForm, setAuthorForm] = useState({ name: '', bio: '' })
  const [authorError, setAuthorError] = useState('')

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false)
  const [editingCat, setEditingCat] = useState(null)
  const [catForm, setCatForm] = useState({ name: '', description: '' })
  const [catError, setCatError] = useState('')

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null) // { type: 'book'|'author'|'category', item }

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [booksRes, copiesRes, authorsRes, catsRes] = await Promise.all([
        bookService.getBooks({ sort: 'newest' }),
        bookService.getCopies(),
        bookService.getAuthors(),
        bookService.getCategories(),
      ])
      setBooks(booksRes.items || [])
      setCopies(copiesRes.items || [])
      setAuthors(authorsRes.items || [])
      setCategories(catsRes.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải dữ liệu kho sách.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll])

  // --- Book CRUD ---
  const openCreateBook = () => {
    setEditingBook(null)
    setBookForm({
      ...EMPTY_BOOK,
      author_id: authors[0]?.id ? String(authors[0].id) : '',
      category_id: categories[0]?.id ? String(categories[0].id) : '',
    })
    setBookErrors({})
    setBookModalOpen(true)
  }

  const openEditBook = (book) => {
    setEditingBook(book)
    setBookForm({
      title: book.title || '',
      isbn: book.isbn || '',
      author_id: String(book.author_id || ''),
      category_id: String(book.category_id || ''),
      publisher: book.publisher || '',
      publish_year: book.publish_year ? String(book.publish_year) : '',
      cover_url: book.cover_url || '',
      description: book.description || '',
    })
    setBookErrors({})
    setBookModalOpen(true)
  }

  const handleSaveBook = async (e) => {
    e.preventDefault()
    const errs = {
      title: validateRequired(bookForm.title, 'tên đầu sách'),
      author_id: validateRequired(bookForm.author_id, 'tác giả'),
      category_id: validateRequired(bookForm.category_id, 'thể loại'),
      publish_year: validateYear(bookForm.publish_year),
      cover_url: validateUrl(bookForm.cover_url),
    }
    setBookErrors(errs)
    if (hasErrors(errs)) return

    setBusy(true)
    try {
      const payload = {
        ...bookForm,
        author_id: Number(bookForm.author_id),
        category_id: Number(bookForm.category_id),
        publish_year: bookForm.publish_year ? Number(bookForm.publish_year) : null,
      }
      if (editingBook) {
        await bookService.updateBook(editingBook.id, payload)
        toast.success(`Đã cập nhật đầu sách "${bookForm.title}".`)
      } else {
        await bookService.createBook(payload)
        toast.success(`Đã thêm đầu sách "${bookForm.title}".`)
      }
      setBookModalOpen(false)
      await loadAll()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  // --- Copy CRUD ---
  const openCreateCopy = (preselectedBookId = '') => {
    setEditingCopy(null)
    setCopyForm({
      book_id: preselectedBookId ? String(preselectedBookId) : books[0]?.id ? String(books[0].id) : '',
      barcode: '',
      status: 'available',
      condition_note: '',
    })
    setCopyErrors({})
    setCopyModalOpen(true)
  }

  const openEditCopy = (copy) => {
    setEditingCopy(copy)
    setCopyForm({
      book_id: String(copy.book_id),
      barcode: copy.barcode,
      status: copy.status,
      condition_note: copy.condition_note || '',
    })
    setCopyErrors({})
    setCopyModalOpen(true)
  }

  const handleSaveCopy = async (e) => {
    e.preventDefault()
    if (!editingCopy) {
      const errs = {
        book_id: validateRequired(copyForm.book_id, 'đầu sách'),
        barcode: validateRequired(copyForm.barcode, 'mã vạch'),
      }
      setCopyErrors(errs)
      if (hasErrors(errs)) return
    }

    setBusy(true)
    try {
      if (editingCopy) {
        await bookService.updateCopy(editingCopy.id, {
          status: ['reserved', 'borrowed'].includes(editingCopy.status) ? undefined : copyForm.status,
          condition_note: copyForm.condition_note,
        })
        toast.success(`Đã cập nhật bản sao ${editingCopy.barcode}.`)
      } else {
        await bookService.createCopy(Number(copyForm.book_id), {
          barcode: copyForm.barcode.trim().toUpperCase(),
          condition_note: copyForm.condition_note.trim(),
        })
        toast.success(`Đã nhập bản sao mã vạch ${copyForm.barcode.trim().toUpperCase()}.`)
      }
      setCopyModalOpen(false)
      await loadAll()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  // --- Author CRUD ---
  const openAuthorModal = (author = null) => {
    setEditingAuthor(author)
    setAuthorForm({ name: author?.name || '', bio: author?.bio || '' })
    setAuthorError('')
    setAuthorModalOpen(true)
  }

  const handleSaveAuthor = async (e) => {
    e.preventDefault()
    if (!authorForm.name.trim()) {
      setAuthorError('Vui lòng nhập tên tác giả.')
      return
    }
    setBusy(true)
    try {
      if (editingAuthor) {
        await bookService.updateAuthor(editingAuthor.id, authorForm)
        toast.success('Đã cập nhật tác giả.')
      } else {
        await bookService.createAuthor(authorForm)
        toast.success('Đã thêm tác giả mới.')
      }
      setAuthorModalOpen(false)
      await loadAll()
    } catch (err) {
      setAuthorError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // --- Category CRUD ---
  const openCatModal = (cat = null) => {
    setEditingCat(cat)
    setCatForm({ name: cat?.name || '', description: cat?.description || '' })
    setCatError('')
    setCatModalOpen(true)
  }

  const handleSaveCat = async (e) => {
    e.preventDefault()
    if (!catForm.name.trim()) {
      setCatError('Vui lòng nhập tên thể loại.')
      return
    }
    setBusy(true)
    try {
      if (editingCat) {
        await bookService.updateCategory(editingCat.id, catForm)
        toast.success('Đã cập nhật thể loại.')
      } else {
        await bookService.createCategory(catForm)
        toast.success('Đã thêm thể loại mới.')
      }
      setCatModalOpen(false)
      await loadAll()
    } catch (err) {
      setCatError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // --- Unified Delete ---
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      if (deleteTarget.type === 'book') {
        await bookService.deleteBook(deleteTarget.item.id)
        toast.info(`Đã xóa đầu sách "${deleteTarget.item.title}".`)
      } else if (deleteTarget.type === 'author') {
        await bookService.deleteAuthor(deleteTarget.item.id)
        toast.info(`Đã xóa tác giả "${deleteTarget.item.name}".`)
      } else if (deleteTarget.type === 'category') {
        await bookService.deleteCategory(deleteTarget.item.id)
        toast.info(`Đã xóa thể loại "${deleteTarget.item.name}".`)
      }
      setDeleteTarget(null)
      await loadAll()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const filteredBooks = books.filter((b) => {
    const q = bookSearch.trim().toLowerCase()
    if (!q) return true
    return (
      b.title.toLowerCase().includes(q) ||
      b.author_name.toLowerCase().includes(q) ||
      (b.isbn || '').toLowerCase().includes(q)
    )
  })

  const filteredCopies = copies.filter((c) => {
    if (copyBookFilter && String(c.book_id) !== copyBookFilter) return false
    if (copyStatusFilter && c.status !== copyStatusFilter) return false
    return true
  })
  const tabItems = { books: filteredBooks, copies: filteredCopies, authors, categories }
  const list = usePagination(tabItems[activeTab], [activeTab, bookSearch, copyBookFilter, copyStatusFilter])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Nghiệp vụ thủ thư</div>
          <h1>Quản lý kho sách</h1>
          <p className="page-header__desc">
            Thêm, sửa, xóa đầu sách; nhập bản sao vật lý theo mã vạch; ghi nhận sách hư hỏng/mất và quản lý danh mục
            tác giả, thể loại.
          </p>
        </div>
        <div className="page-header__actions">
          <Button variant="secondary" onClick={() => openCreateCopy()}>
            <Barcode size={16} aria-hidden="true" />
            Nhập bản sao mới
          </Button>
          <Button variant="primary" onClick={openCreateBook}>
            <Plus size={16} aria-hidden="true" />
            Thêm đầu sách
          </Button>
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label="Danh mục quản lý kho">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'books'}
          className={`tab ${activeTab === 'books' ? 'tab--active' : ''}`}
          onClick={() => setActiveTab('books')}
        >
          <Books size={16} aria-hidden="true" />
          Đầu sách <span className="tab__count">{books.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'copies'}
          className={`tab ${activeTab === 'copies' ? 'tab--active' : ''}`}
          onClick={() => setActiveTab('copies')}
        >
          <Barcode size={16} aria-hidden="true" />
          Bản sao &amp; Mã vạch <span className="tab__count">{copies.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'authors'}
          className={`tab ${activeTab === 'authors' ? 'tab--active' : ''}`}
          onClick={() => setActiveTab('authors')}
        >
          <Users size={16} aria-hidden="true" />
          Tác giả <span className="tab__count">{authors.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'categories'}
          className={`tab ${activeTab === 'categories' ? 'tab--active' : ''}`}
          onClick={() => setActiveTab('categories')}
        >
          <Tag size={16} aria-hidden="true" />
          Thể loại <span className="tab__count">{categories.length}</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadAll} />
      ) : null}

      {/* TAB 1: BOOKS */}
      {!loading && !error && activeTab === 'books' ? (
        <div>
          <div className="toolbar">
            <div className="toolbar__search">
              <MagnifyingGlass size={18} className="toolbar__search-icon" aria-hidden="true" />
              <label htmlFor="inv-book-search" className="sr-only">
                Tìm đầu sách trong kho
              </label>
              <input
                id="inv-book-search"
                type="search"
                className="field__input"
                placeholder="Lọc theo tên sách, tác giả hoặc ISBN..."
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
              />
            </div>
            <Button variant="primary" size="sm" onClick={openCreateBook}>
              <Plus size={15} aria-hidden="true" />
              Thêm đầu sách
            </Button>
          </div>

          {filteredBooks.length === 0 ? (
            <EmptyState
              title="Chưa có đầu sách phù hợp"
              description="Hãy thêm đầu sách mới hoặc xóa từ khóa tìm kiếm."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Đầu sách</th>
                    <th>Thể loại</th>
                    <th>ISBN</th>
                    <th>Bản sao</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {list.items.map((book) => (
                    <tr key={book.id}>
                      <td>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                          <BookCover book={book} size="sm" />
                          <div>
                            <Link to={`/books/${book.id}`} style={{ fontWeight: 600 }}>
                              {book.title}
                            </Link>
                            <div className="text-xs text-muted">
                              {book.author_name} {book.publish_year ? `· ${book.publish_year}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone="neutral">{book.category_name}</Badge>
                      </td>
                      <td className="mono text-xs">{book.isbn || '—'}</td>
                      <td>
                        <Badge tone={book.available_copies > 0 ? 'success' : 'neutral'}>
                          {book.available_copies}/{book.total_copies} sẵn sàng
                        </Badge>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => openCreateCopy(book.id)}
                            title="Nhập thêm bản sao mã vạch"
                          >
                            <Barcode size={14} aria-hidden="true" />
                            + Bản sao
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEditBook(book)}>
                            <PencilSimple size={14} aria-hidden="true" />
                            Sửa
                          </Button>
                          <Button
                            variant="danger-outline"
                            size="sm"
                            onClick={() => setDeleteTarget({ type: 'book', item: book })}
                          >
                            <Trash size={14} aria-hidden="true" />
                            Xóa
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: COPIES / BARCODES */}
      {!loading && !error && activeTab === 'copies' ? (
        <div>
          <div className="toolbar">
            <div className="toolbar__select" style={{ flex: '1 1 240px' }}>
              <label htmlFor="copy-book-filter" className="sr-only">
                Lọc theo đầu sách
              </label>
              <select
                id="copy-book-filter"
                className="field__select"
                value={copyBookFilter}
                onChange={(e) => setCopyBookFilter(e.target.value)}
              >
                <option value="">Tất cả đầu sách</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="toolbar__select">
              <label htmlFor="copy-status-filter" className="sr-only">
                Lọc theo tình trạng bản sao
              </label>
              <select
                id="copy-status-filter"
                className="field__select"
                value={copyStatusFilter}
                onChange={(e) => setCopyStatusFilter(e.target.value)}
              >
                <option value="">Mọi tình trạng</option>
                <option value="available">Sẵn sàng</option>
                <option value="borrowed">Đang cho mượn</option>
                <option value="damaged">Hư hỏng</option>
                <option value="lost">Mất sách</option>
              </select>
            </div>

            <Button variant="primary" size="sm" onClick={() => openCreateCopy(copyBookFilter)}>
              <Plus size={15} aria-hidden="true" />
              Nhập bản sao
            </Button>
          </div>

          {filteredCopies.length === 0 ? (
            <EmptyState
              title="Không có bản sao nào"
              description="Hãy nhập mã vạch cho từng cuốn sách vật lý để bạn đọc có thể mượn."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã vạch</th>
                    <th>Đầu sách</th>
                    <th>Trạng thái</th>
                    <th>Ghi chú tình trạng</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {list.items.map((copy) => {
                    const meta = COPY_STATUS_META[copy.status] || { label: copy.status, tone: 'neutral' }
                    return (
                      <tr key={copy.id}>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {copy.barcode}
                        </td>
                        <td>
                          <Link to={`/books/${copy.book_id}`} style={{ fontWeight: 600 }}>
                            {copy.book_title}
                          </Link>
                        </td>
                        <td>
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td className="text-muted">{copy.condition_note || '—'}</td>
                        <td>
                          <Button variant="secondary" size="sm" onClick={() => openEditCopy(copy)}>
                            <PencilSimple size={14} aria-hidden="true" />
                            Cập nhật
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 3: AUTHORS */}
      {!loading && !error && activeTab === 'authors' ? (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-4)' }}>
            <Button variant="primary" size="sm" onClick={() => openAuthorModal()}>
              <Plus size={15} aria-hidden="true" />
              Thêm tác giả
            </Button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên tác giả</th>
                  <th>Tiểu sử</th>
                  <th>Số đầu sách</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.name}</td>
                    <td className="text-muted" style={{ maxWidth: '420px' }}>
                      {a.bio || '—'}
                    </td>
                    <td>{a.book_count}</td>
                    <td>
                      <div className="table-actions">
                        <Button variant="ghost" size="sm" onClick={() => openAuthorModal(a)}>
                          <PencilSimple size={14} aria-hidden="true" />
                          Sửa
                        </Button>
                        <Button
                          variant="danger-outline"
                          size="sm"
                          onClick={() => setDeleteTarget({ type: 'author', item: a })}
                        >
                          <Trash size={14} aria-hidden="true" />
                          Xóa
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* TAB 4: CATEGORIES */}
      {!loading && !error && activeTab === 'categories' ? (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-4)' }}>
            <Button variant="primary" size="sm" onClick={() => openCatModal()}>
              <Plus size={15} aria-hidden="true" />
              Thêm thể loại
            </Button>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên thể loại</th>
                  <th>Mô tả</th>
                  <th>Số đầu sách</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {list.items.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td className="text-muted" style={{ maxWidth: '420px' }}>
                      {c.description || '—'}
                    </td>
                    <td>{c.book_count}</td>
                    <td>
                      <div className="table-actions">
                        <Button variant="ghost" size="sm" onClick={() => openCatModal(c)}>
                          <PencilSimple size={14} aria-hidden="true" />
                          Sửa
                        </Button>
                        <Button
                          variant="danger-outline"
                          size="sm"
                          onClick={() => setDeleteTarget({ type: 'category', item: c })}
                        >
                          <Trash size={14} aria-hidden="true" />
                          Xóa
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {!loading && !error && <Pagination list={list} label="quản lý kho" />}

      {/* MODAL: BOOK CREATE / EDIT */}
      <Modal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title={editingBook ? 'Chỉnh sửa đầu sách' : 'Thêm đầu sách mới'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBookModalOpen(false)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="book-crud-form" disabled={busy}>
              {busy ? 'Đang lưu...' : editingBook ? 'Lưu cập nhật' : 'Tạo đầu sách'}
            </Button>
          </>
        }
      >
        <form id="book-crud-form" className="form-stack" onSubmit={handleSaveBook} noValidate>
          <FormField id="bk-title" label="Tên đầu sách" required error={bookErrors.title}>
            <input
              id="bk-title"
              className={`field__input ${bookErrors.title ? 'field__input--error' : ''}`}
              value={bookForm.title}
              onChange={(e) => setBookForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Ví dụ: Nhà giả kim"
            />
          </FormField>

          <div className="form-grid-2">
            <FormField id="bk-author" label="Tác giả" required error={bookErrors.author_id}>
              <select
                id="bk-author"
                className={`field__select ${bookErrors.author_id ? 'field__select--error' : ''}`}
                value={bookForm.author_id}
                onChange={(e) => setBookForm((p) => ({ ...p, author_id: e.target.value }))}
              >
                <option value="">-- Chọn tác giả --</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="bk-category" label="Thể loại" required error={bookErrors.category_id}>
              <select
                id="bk-category"
                className={`field__select ${bookErrors.category_id ? 'field__select--error' : ''}`}
                value={bookForm.category_id}
                onChange={(e) => setBookForm((p) => ({ ...p, category_id: e.target.value }))}
              >
                <option value="">-- Chọn thể loại --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="form-grid-2">
            <FormField id="bk-isbn" label="Mã ISBN" hint="Mã duy nhất (nếu có)">
              <input
                id="bk-isbn"
                className="field__input mono"
                value={bookForm.isbn}
                onChange={(e) => setBookForm((p) => ({ ...p, isbn: e.target.value }))}
                placeholder="978-604-..."
              />
            </FormField>

            <FormField id="bk-year" label="Năm xuất bản" error={bookErrors.publish_year}>
              <input
                id="bk-year"
                type="number"
                className={`field__input ${bookErrors.publish_year ? 'field__input--error' : ''}`}
                value={bookForm.publish_year}
                onChange={(e) => setBookForm((p) => ({ ...p, publish_year: e.target.value }))}
                placeholder="2024"
              />
            </FormField>
          </div>

          <div className="form-grid-2">
            <FormField id="bk-publisher" label="Nhà xuất bản">
              <input
                id="bk-publisher"
                className="field__input"
                value={bookForm.publisher}
                onChange={(e) => setBookForm((p) => ({ ...p, publisher: e.target.value }))}
                placeholder="NXB Trẻ"
              />
            </FormField>

            <FormField id="bk-cover" label="URL ảnh bìa" error={bookErrors.cover_url} hint="Để trống nếu dùng bìa mặc định">
              <input
                id="bk-cover"
                type="url"
                className={`field__input ${bookErrors.cover_url ? 'field__input--error' : ''}`}
                value={bookForm.cover_url}
                onChange={(e) => setBookForm((p) => ({ ...p, cover_url: e.target.value }))}
                placeholder="https://..."
              />
            </FormField>
          </div>

          <FormField id="bk-desc" label="Mô tả nội dung">
            <textarea
              id="bk-desc"
              className="field__textarea"
              value={bookForm.description}
              onChange={(e) => setBookForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Tóm tắt ngắn gọn nội dung đầu sách..."
              rows={3}
            />
          </FormField>
        </form>
      </Modal>

      {/* MODAL: COPY CREATE / EDIT */}
      <Modal
        isOpen={copyModalOpen}
        onClose={() => setCopyModalOpen(false)}
        title={editingCopy ? `Cập nhật bản sao ${editingCopy.barcode}` : 'Nhập bản sao vật lý mới'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCopyModalOpen(false)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="copy-crud-form" disabled={busy}>
              {busy ? 'Đang lưu...' : editingCopy ? 'Lưu tình trạng' : 'Nhập kho'}
            </Button>
          </>
        }
      >
        <form id="copy-crud-form" className="form-stack" onSubmit={handleSaveCopy} noValidate>
          {!editingCopy ? (
            <>
              <FormField id="cp-book" label="Đầu sách" required error={copyErrors.book_id}>
                <select
                  id="cp-book"
                  className={`field__select ${copyErrors.book_id ? 'field__select--error' : ''}`}
                  value={copyForm.book_id}
                  onChange={(e) => setCopyForm((p) => ({ ...p, book_id: e.target.value }))}
                >
                  <option value="">-- Chọn đầu sách --</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="cp-barcode"
                label="Mã vạch duy nhất"
                required
                error={copyErrors.barcode}
                hint="Ví dụ: VH-006, CN-005 (tự động viết hoa)"
              >
                <input
                  id="cp-barcode"
                  className={`field__input mono ${copyErrors.barcode ? 'field__input--error' : ''}`}
                  value={copyForm.barcode}
                  onChange={(e) => setCopyForm((p) => ({ ...p, barcode: e.target.value }))}
                  placeholder="VH-006"
                />
              </FormField>
            </>
          ) : (
            <FormField
              id="cp-status"
              label="Tình trạng bản sao"
              hint={
                ['reserved', 'borrowed'].includes(editingCopy.status)
                  ? 'Bản sao đã gắn với phiếu. Xử lý tại màn hình Duyệt mượn & trả.'
                  : 'Ghi nhận sách sẵn sàng, hư hỏng hoặc đã mất.'
              }
            >
              <select
                id="cp-status"
                className="field__select"
                value={copyForm.status}
                disabled={['reserved', 'borrowed'].includes(editingCopy.status)}
                onChange={(e) => setCopyForm((p) => ({ ...p, status: e.target.value }))}
              >
                {['reserved', 'borrowed'].includes(editingCopy.status) ? (
                  <option value={editingCopy.status}>{COPY_STATUS_META[editingCopy.status].label}</option>
                ) : null}
                <option value="available">Sẵn sàng (available)</option>
                <option value="damaged">Hư hỏng (damaged)</option>
                <option value="lost">Mất sách (lost)</option>
              </select>
            </FormField>
          )}

          <FormField id="cp-note" label="Ghi chú tình trạng">
            <input
              id="cp-note"
              className="field__input"
              value={copyForm.condition_note}
              onChange={(e) => setCopyForm((p) => ({ ...p, condition_note: e.target.value }))}
              placeholder="Ví dụ: Bìa mới, nguyên vẹn / rách nhẹ trang cuối..."
            />
          </FormField>
        </form>
      </Modal>

      {/* MODAL: AUTHOR */}
      <Modal
        isOpen={authorModalOpen}
        onClose={() => setAuthorModalOpen(false)}
        title={editingAuthor ? 'Chỉnh sửa tác giả' : 'Thêm tác giả mới'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setAuthorModalOpen(false)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="author-crud-form" disabled={busy}>
              {busy ? 'Đang lưu...' : 'Lưu tác giả'}
            </Button>
          </>
        }
      >
        <form id="author-crud-form" className="form-stack" onSubmit={handleSaveAuthor}>
          <FormField id="au-name" label="Tên tác giả" required error={authorError}>
            <input
              id="au-name"
              className={`field__input ${authorError ? 'field__input--error' : ''}`}
              value={authorForm.name}
              onChange={(e) => setAuthorForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Nguyễn Du"
            />
          </FormField>
          <FormField id="au-bio" label="Tiểu sử ngắn">
            <textarea
              id="au-bio"
              className="field__textarea"
              value={authorForm.bio}
              onChange={(e) => setAuthorForm((p) => ({ ...p, bio: e.target.value }))}
              rows={3}
            />
          </FormField>
        </form>
      </Modal>

      {/* MODAL: CATEGORY */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Chỉnh sửa thể loại' : 'Thêm thể loại mới'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCatModalOpen(false)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="cat-crud-form" disabled={busy}>
              {busy ? 'Đang lưu...' : 'Lưu thể loại'}
            </Button>
          </>
        }
      >
        <form id="cat-crud-form" className="form-stack" onSubmit={handleSaveCat}>
          <FormField id="ct-name" label="Tên thể loại" required error={catError}>
            <input
              id="ct-name"
              className={`field__input ${catError ? 'field__input--error' : ''}`}
              value={catForm.name}
              onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Tâm lý học"
            />
          </FormField>
          <FormField id="ct-desc" label="Mô tả">
            <textarea
              id="ct-desc"
              className="field__textarea"
              value={catForm.description}
              onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
              rows={3}
            />
          </FormField>
        </form>
      </Modal>

      {/* MODAL: DELETE CONFIRMATION */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Xác nhận xóa?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete} disabled={busy}>
              {busy ? 'Đang xóa...' : 'Xóa'}
            </Button>
          </>
        }
      >
        <p className="text-muted">
          Bạn có chắc chắn muốn xóa{' '}
          <strong>{deleteTarget?.item?.title || deleteTarget?.item?.name}</strong>? Hệ thống sẽ tự động chặn xóa nếu
          dữ liệu đang được liên kết bởi bản sao hoặc lịch sử mượn trả.
        </p>
      </Modal>
    </div>
  )
}
