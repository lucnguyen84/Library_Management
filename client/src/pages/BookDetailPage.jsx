import React, { useCallback, useEffect, useState } from 'react'
import useResource from '../hooks/useResource'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookBookmark,
  CheckCircle,
  WarningCircle,
  Info,
  PencilSimple,
  Trash,
  Barcode,
  EyeSlash,
} from '@phosphor-icons/react'
import { bookService } from '../services/bookService'
import { borrowService } from '../services/borrowService'
import { reviewService } from '../services/reviewService'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  BORROW_STATUS_META,
  COPY_STATUS_META,
  formatDate,
  formatReviewDate,
  getEffectiveBorrowStatus,
} from '../utils/formatters'
import BookCover from '../components/ui/BookCover'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'
import { StarRatingDisplay, StarRatingInput } from '../components/ui/StarRating'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

export default function BookDetailPage() {
  const { id } = useParams()
  const { user, isAuthenticated } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [borrowingBusy, setBorrowingBusy] = useState(false)
  const [borrowOpen, setBorrowOpen] = useState(false)
  const closeBorrow = useCallback(() => {
    if (!borrowingBusy) setBorrowOpen(false)
  }, [borrowingBusy])

  // Review form state
  const [reviewFormOpen, setReviewFormOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)
  const closeReviewForm = useCallback(() => {
    if (!reviewBusy) setReviewFormOpen(false)
  }, [reviewBusy])
  const [deleteReviewOpen, setDeleteReviewOpen] = useState(false)

  const fetchData = useCallback(signal =>
    bookService.getBookDetail(id, signal), [id, user?.id, user?.role])
  const { data, loading, error, reload: loadDetail } = useResource(fetchData, 'Không thể tải thông tin đầu sách.')

  const handleRequestBorrow = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/books/${id}` } })
      return
    }
    setBorrowOpen(true)
  }

  const submitBorrow = async (event) => {
    event.preventDefault()
    if (borrowingBusy) return
    const fields = new FormData(event.currentTarget)
    setBorrowingBusy(true)
    try {
      await borrowService.createBorrowRequest(Number(id), fields.get('pickup_date'), fields.get('reader_note'))
      setBorrowOpen(false)
      toast.success('Đã gửi yêu cầu mượn sách. Thủ thư sẽ kiểm tra và duyệt phiếu của bạn.')
      await loadDetail()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBorrowingBusy(false)
    }
  }

  const openCreateReview = () => {
    setRating(5)
    setComment('')
    setReviewError('')
    setReviewFormOpen(true)
  }

  const openEditReview = (existing) => {
    setRating(existing.rating)
    setComment(existing.comment || '')
    setReviewError('')
    setReviewFormOpen(true)
  }

  const handleSubmitReview = async (e) => {
    e.preventDefault()
    if (!rating || rating < 1 || rating > 5) {
      setReviewError('Vui lòng chọn điểm đánh giá từ 1 đến 5 sao.')
      return
    }
    if (!comment.trim() || comment.trim().length < 5) {
      setReviewError('Vui lòng viết nhận xét ít nhất 5 ký tự.')
      return
    }

    setReviewBusy(true)
    setReviewError('')
    try {
      const existing = data?.memberContext?.myReview
      if (existing) {
        await reviewService.updateReview(existing.id, { rating, comment: comment.trim() })
        toast.success('Đã cập nhật đánh giá của bạn.')
      } else {
        await reviewService.createReview(Number(id), { rating, comment: comment.trim() })
        toast.success('Cảm ơn bạn đã gửi đánh giá cho đầu sách này.')
      }
      setReviewFormOpen(false)
      await loadDetail()
    } catch (err) {
      setReviewError(err.message)
    } finally {
      setReviewBusy(false)
    }
  }

  const handleDeleteReview = async () => {
    const existing = data?.memberContext?.myReview
    if (!existing) return
    setReviewBusy(true)
    try {
      await reviewService.deleteReview(existing.id)
      toast.info('Đã xóa đánh giá của bạn.')
      setDeleteReviewOpen(false)
      await loadDetail()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setReviewBusy(false)
    }
  }

  const { item: book, copies = [], reviews = [], memberContext } = data || {}
  const myReview = memberContext?.myReview
  const otherReviews = myReview
    ? reviews.filter((rev) => rev.id !== myReview.id && rev.user_id !== user?.id)
    : reviews
  const copyList = usePagination(copies, [id])
  const reviewList = usePagination(otherReviews, [id, user?.id])
  const { hash } = useLocation()
  useEffect(() => {
    if (!loading && book && hash === '#reviews') {
      document.getElementById('reviews')?.scrollIntoView({ block: 'start' })
    }
  }, [loading, book?.id, hash])

  if (loading) {
    return <TableSkeleton rows={6} />
  }

  if (error || !data?.item) {
    return <ErrorState title="Không tìm thấy sách" message={error} onRetry={loadDetail} />
  }

  // Determine member borrow eligibility message
  let borrowBlockReason = ''
  if (user?.role === 'member' && memberContext) {
    if (memberContext.activeLoanForBook) {
      const eff = getEffectiveBorrowStatus(memberContext.activeLoanForBook)
      borrowBlockReason = `Bạn hiện đã có phiếu "${BORROW_STATUS_META[eff]?.label}" cho đầu sách này.`
    } else if (memberContext.hasOverdue) {
      borrowBlockReason = 'Bạn đang có sách quá hạn chưa trả nên tạm thời không thể gửi yêu cầu mượn mới.'
    } else if (memberContext.activeLoansCount >= memberContext.maxActiveLoans) {
      borrowBlockReason = `Bạn đã đạt giới hạn tối đa ${memberContext.maxActiveLoans} phiếu chờ duyệt, chờ nhận và đang mượn cùng lúc.`
    } else if (book.available_copies === 0) {
      borrowBlockReason = 'Hiện chưa có bản sao sẵn sàng trong kho để mượn.'
    }
  }

  return (
    <div className="form-stack" style={{ gap: 'var(--space-8)' }}>
      <div>
        <Link to="/" className="btn btn--ghost btn--sm" style={{ paddingLeft: 0 }}>
          <ArrowLeft size={16} aria-hidden="true" />
          Quay lại danh mục sách
        </Link>
      </div>

      <section className="book-detail-layout">
        <div className="form-stack">
          <BookCover book={book} />

          <div className="card card--padded form-stack" style={{ gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="text-sm text-muted">Tình trạng kho</span>
              <Badge tone={book.available_copies > 0 ? 'success' : 'neutral'}>
                {book.available_copies > 0 ? `Còn ${book.available_copies} bản sẵn` : 'Tạm hết bản'}
              </Badge>
            </div>
            <p className="text-xs text-muted">
              Tổng số bản sao trong thư viện: <strong>{book.total_copies}</strong> (đang cho mượn:{' '}
              <strong>{book.borrowed_copies}</strong>).
            </p>

            {!isAuthenticated ? (
              <Button variant="primary" fullWidth onClick={handleRequestBorrow}>
                <BookBookmark size={17} aria-hidden="true" />
                Đăng nhập để mượn sách
              </Button>
            ) : user.role === 'member' ? (
              <>
                <Button
                  variant="primary"
                  fullWidth
                  disabled={Boolean(borrowBlockReason) || borrowingBusy}
                  onClick={handleRequestBorrow}
                >
                  <BookBookmark size={17} aria-hidden="true" />
                  {borrowingBusy ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu mượn sách'}
                </Button>
                {borrowBlockReason ? (
                  <div className="alert alert--warning" role="status">
                    <WarningCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
                    <span className="text-xs">{borrowBlockReason}</span>
                  </div>
                ) : (
                  <p className="text-xs text-muted">
                    Hạn mức hiện tại: <strong>{memberContext?.activeLoansCount ?? 0}/{memberContext?.maxActiveLoans ?? 5}</strong> phiếu chờ &amp; đang
                    mượn.
                  </p>
                )}
              </>
            ) : user.role === 'librarian' ? (
              <Link to="/librarian/inventory" className="btn btn--secondary btn--full">
                Quản lý đầu sách &amp; bản sao
              </Link>
            ) : (
              <div className="alert alert--info">
                <Info size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                <span className="text-xs">Tài khoản Quản trị viên chỉ xem thông tin đầu sách và lịch sử hệ thống.</span>
              </div>
            )}
          </div>
        </div>

        <div className="form-stack book-detail-content">
          <header className="book-detail-heading">
            <span className="page-header__eyebrow">{book.category_name}</span>
            <h1>{book.title}</h1>
            <p style={{ marginTop: '0.4rem', fontSize: '1.05rem', color: 'var(--color-text-secondary)' }}>
              Tác giả: <strong style={{ color: 'var(--color-text)' }}>{book.author_name}</strong>
            </p>
            <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
              <StarRatingDisplay value={book.avg_rating} count={book.review_count} size={18} />
              <span className="text-xs text-muted">
                (Điểm trung bình chỉ tính trên các đánh giá đang hiển thị)
              </span>
            </div>
          </header>

          <div className="meta-list">
            <div>
              <div className="meta-item__label">Mã ISBN</div>
              <div className="meta-item__value mono">{book.isbn || 'Chưa cập nhật'}</div>
            </div>
            <div>
              <div className="meta-item__label">Nhà xuất bản</div>
              <div className="meta-item__value">{book.publisher || '—'}</div>
            </div>
            <div>
              <div className="meta-item__label">Năm xuất bản</div>
              <div className="meta-item__value">{book.publish_year || '—'}</div>
            </div>
            <div>
              <div className="meta-item__label">Thể loại</div>
              <div className="meta-item__value">{book.category_name}</div>
            </div>
          </div>

          <div className="card card--padded form-stack" style={{ gap: 'var(--space-3)' }}>
            <h2>Giới thiệu nội dung</h2>
            <p style={{ color: 'var(--color-text-secondary)', whiteSpace: 'pre-line' }}>
              {book.description || 'Chưa có mô tả chi tiết cho đầu sách này.'}
            </p>
            {book.author_bio ? (
              <div
                style={{
                  marginTop: 'var(--space-2)',
                  paddingTop: 'var(--space-3)',
                  borderTop: '1px solid var(--color-border)',
                }}
              >
                <h3 style={{ fontSize: '0.9rem', marginBottom: '0.25rem' }}>Về tác giả {book.author_name}</h3>
                <p className="text-sm text-muted">{book.author_bio}</p>
              </div>
            ) : null}
          </div>

          {copies.length > 0 ? (
            <div className="card">
              <div className="card__header">
                <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <Barcode size={20} aria-hidden="true" />
                  Bản sao vật lý trong kho ({copies.length})
                </h2>
              </div>
              <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã vạch</th>
                      <th>Trạng thái</th>
                      <th>Ghi chú tình trạng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {copyList.items.map((copy) => {
                      const meta = COPY_STATUS_META[copy.status] || { label: copy.status, tone: 'neutral' }
                      return (
                        <tr key={copy.id}>
                          <td className="mono" style={{ fontWeight: 600 }}>
                            {copy.barcode}
                          </td>
                          <td>
                            <Badge tone={meta.tone}>{meta.label}</Badge>
                          </td>
                          <td className="text-muted">{copy.condition_note || '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination list={copyList} label="bản sao của đầu sách" />
            </div>
          ) : null}

          {/* Reviews Section */}
          <section id="reviews" className="card" aria-labelledby="reviews-heading" style={{ scrollMarginTop: '6rem' }}>
            <div className="card__header">
              <div>
                <h2 id="reviews-heading" style={{ fontSize: '1.15rem' }}>
                  Đánh giá của bạn đọc ({reviews.length})
                </h2>
                <p className="text-xs text-muted">
                  Bạn đọc đã hoàn trả sách có thể chấm từ 1 đến 5 sao và chia sẻ nhận xét.
                </p>
              </div>
              {user?.role === 'member' && memberContext?.canReview && !myReview ? (
                <Button variant="primary" size="sm" onClick={openCreateReview}>
                  Viết đánh giá
                </Button>
              ) : null}
            </div>

            <div className="card__body form-stack">
              {user?.role === 'member' && !memberContext?.canReview ? (
                <div className="alert alert--info">
                  <Info size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <span>Chỉ bạn đọc đã mượn và trả đầu sách này mới có thể gửi đánh giá.</span>
                </div>
              ) : null}

              {myReview && myReview.status === 'hidden' ? (
                <div className="alert alert--warning">
                  <EyeSlash size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
                  <div>
                    <strong>Đánh giá của bạn hiện đang bị ẩn bởi thủ thư.</strong>
                    <div className="text-xs" style={{ marginTop: '0.2rem' }}>
                      Lý do: {myReview.moderation_reason || 'Không đáp ứng quy định cộng đồng.'}
                    </div>
                  </div>
                </div>
              ) : null}

              {myReview ? (
                <div
                  style={{
                    padding: 'var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div className="review-item__header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <strong>Đánh giá của bạn</strong>
                      <Badge tone={myReview.status === 'visible' ? 'success' : 'neutral'}>
                        {myReview.status === 'visible' ? 'Công khai' : 'Đang bị ẩn'}
                      </Badge>
                    </div>
                    <div className="table-actions">
                      <Button variant="secondary" size="sm" onClick={() => openEditReview(myReview)}>
                        <PencilSimple size={14} aria-hidden="true" />
                        Sửa
                      </Button>
                      <Button variant="danger-outline" size="sm" onClick={() => setDeleteReviewOpen(true)}>
                        <Trash size={14} aria-hidden="true" />
                        Xóa
                      </Button>
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: '0.4rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-2)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <StarRatingDisplay value={myReview.rating} size={15} />
                    <span className="text-xs text-muted">{formatReviewDate(myReview)}</span>
                  </div>
                  <p style={{ marginTop: '0.5rem' }}>{myReview.comment}</p>
                </div>
              ) : null}

              {reviews.length === 0 && !myReview ? (
                <EmptyState
                  title="Chưa có đánh giá công khai"
                  description="Hãy là người đầu tiên chia sẻ cảm nhận sau khi mượn và đọc xong cuốn sách này."
                />
              ) : otherReviews.length > 0 ? (
                <div>
                  {reviewList.items.map((rev) => (
                    <article key={rev.id} className="review-item">
                      <div className="review-item__header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <strong>{rev.user_name}</strong>
                          {user?.id === rev.user_id ? <Badge tone="info">Của bạn</Badge> : null}
                        </div>
                        <span className="text-xs text-muted">{formatReviewDate(rev)}</span>
                      </div>
                      <StarRatingDisplay value={rev.rating} size={15} />
                      <p style={{ color: 'var(--color-text-secondary)' }}>{rev.comment}</p>
                    </article>
                  ))}
                  <Pagination list={reviewList} label="đánh giá sách" />
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </section>

      {/* Review Create / Edit Modal */}
      <Modal isOpen={borrowOpen} onClose={closeBorrow} title="Yêu cầu mượn sách">
        <form className="form-stack" onSubmit={submitBorrow}>
          <strong>{book.title}</strong>
          <FormField id="pickup-date" label="Ngày lấy sách" required>
            <input id="pickup-date" name="pickup_date" className="field__input" type="date"
              min={new Date().toLocaleDateString('sv-SE')} required />
          </FormField>
          <FormField id="reader-note" label="Ghi chú (tùy chọn)">
            <textarea id="reader-note" name="reader_note" className="field__textarea" rows={3}
              maxLength={500} placeholder="Bạn có yêu cầu gì thêm cho thủ thư?" />
          </FormField>
          <Button type="submit" variant="primary" disabled={borrowingBusy}>
            {borrowingBusy ? 'Đang gửi…' : 'Gửi yêu cầu'}
          </Button>
        </form>
      </Modal>
      <Modal
        isOpen={reviewFormOpen}
        onClose={closeReviewForm}
        title={myReview ? 'Chỉnh sửa đánh giá của bạn' : 'Viết đánh giá đầu sách'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReviewFormOpen(false)} disabled={reviewBusy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="book-review-form" disabled={reviewBusy}>
              <CheckCircle size={16} aria-hidden="true" />
              {reviewBusy ? 'Đang lưu...' : myReview ? 'Lưu thay đổi' : 'Gửi đánh giá'}
            </Button>
          </>
        }
      >
        <form id="book-review-form" className="form-stack" onSubmit={handleSubmitReview}>
          <FormField id="review-rating" label="Chấm điểm" required>
            <StarRatingInput value={rating} onChange={setRating} disabled={reviewBusy} />
          </FormField>

          <FormField
            id="review-comment"
            label="Nhận xét của bạn"
            required
            error={reviewError}
            hint="Chia sẻ cảm nhận về nội dung, chất lượng bản in hoặc mức độ hữu ích."
          >
            <textarea
              id="review-comment"
              className={`field__textarea ${reviewError ? 'field__textarea--error' : ''}`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ví dụ: Sách trình bày mạch lạc, rất dễ tiếp cận cho người mới..."
              rows={4}
            />
          </FormField>
        </form>
      </Modal>

      {/* Delete Review Confirmation */}
      <Modal
        isOpen={deleteReviewOpen}
        onClose={() => setDeleteReviewOpen(false)}
        title="Xóa đánh giá?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteReviewOpen(false)} disabled={reviewBusy}>
              Hủy
            </Button>
            <Button variant="danger" onClick={handleDeleteReview} disabled={reviewBusy}>
              {reviewBusy ? 'Đang xóa...' : 'Xác nhận xóa'}
            </Button>
          </>
        }
      >
        <p className="text-muted">
          Bạn có chắc muốn xóa đánh giá của mình cho cuốn <strong>{book.title}</strong>? Bạn có thể viết lại đánh giá
          mới bất cứ lúc nào.
        </p>
      </Modal>
    </div>
  )
}
