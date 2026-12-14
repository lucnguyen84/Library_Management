import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link } from 'react-router-dom'
import { MagnifyingGlass, Eye, EyeSlash } from '@phosphor-icons/react'
import { reviewService } from '../services/reviewService'
import { useToast } from '../context/ToastContext'
import { REVIEW_STATUS_META, formatReviewDate } from '../utils/formatters'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'
import { StarRatingDisplay } from '../components/ui/StarRating'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

export default function ReviewModerationPage() {
  const toast = useToast()
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [target, setTarget] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadReviews = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await reviewService.getAllReviews({ status: statusFilter, search })
      setReviews(res.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách đánh giá.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    const t = setTimeout(() => loadReviews(), 160)
    return () => clearTimeout(t)
  }, [loadReviews])

  const openModeration = (rev) => {
    setTarget(rev)
    setReason('')
    setReasonError('')
  }

  const handleModerate = async (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      setReasonError('Vui lòng ghi rõ lý do ẩn hoặc khôi phục đánh giá.')
      return
    }
    const nextStatus = target.status === 'visible' ? 'hidden' : 'visible'
    setBusy(true)
    try {
      await reviewService.moderateReview(target.id, {
        status: nextStatus,
        moderation_reason: reason.trim(),
      })
      toast.success(
        nextStatus === 'hidden'
          ? 'Đã ẩn đánh giá và cập nhật lại điểm trung bình đầu sách.'
          : 'Đã khôi phục hiển thị đánh giá.'
      )
      setTarget(null)
      await loadReviews()
    } catch (err) {
      setReasonError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const list = usePagination(reviews, [search, statusFilter])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Kiểm duyệt nội dung</div>
          <h1>Kiểm duyệt đánh giá bạn đọc</h1>
          <p className="page-header__desc">
            Ẩn hoặc hiện lại đánh giá kèm lý do minh bạch. Chỉ những đánh giá đang hiển thị mới được tính vào điểm trung
            bình của đầu sách.
          </p>
        </div>
      </section>

      <div className="tabs" role="tablist" aria-label="Lọc trạng thái đánh giá">
        {[
          { key: '', label: 'Tất cả' },
          { key: 'visible', label: 'Đang hiển thị' },
          { key: 'hidden', label: 'Đã ẩn' },
        ].map((tab) => (
          <button
            key={tab.key || 'all'}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.key}
            className={`tab ${statusFilter === tab.key ? 'tab--active' : ''}`}
            onClick={() => setStatusFilter(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="toolbar__search">
          <MagnifyingGlass size={18} className="toolbar__search-icon" aria-hidden="true" />
          <label htmlFor="review-mod-search" className="sr-only">
            Tìm theo sách, bạn đọc hoặc nội dung đánh giá
          </label>
          <input
            id="review-mod-search"
            type="search"
            className="field__input"
            placeholder="Tìm theo tên sách, bạn đọc hoặc nội dung nhận xét..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadReviews} />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="Không có đánh giá nào"
          description="Không tìm thấy đánh giá phù hợp với bộ lọc hiện tại."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Đầu sách</th>
                <th>Bạn đọc</th>
                <th>Đánh giá</th>
                <th>Trạng thái</th>
                <th>Lý do kiểm duyệt</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((rev) => {
                const meta = REVIEW_STATUS_META[rev.status] || { label: rev.status, tone: 'neutral' }
                return (
                  <tr key={rev.id}>
                    <td>
                      <Link to={`/books/${rev.book_id}`} style={{ fontWeight: 600 }}>
                        {rev.book_title}
                      </Link>
                      <div className="text-xs text-muted">{formatReviewDate(rev)}</div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{rev.user_name}</td>
                    <td style={{ maxWidth: '320px' }}>
                      <StarRatingDisplay value={rev.rating} size={14} />
                      <p className="text-sm text-muted" style={{ marginTop: '0.25rem' }}>
                        {rev.comment || '—'}
                      </p>
                    </td>
                    <td>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </td>
                    <td className="text-xs text-muted" style={{ maxWidth: '220px' }}>
                      {rev.moderation_reason ? (
                        <>
                          <div>{rev.moderation_reason}</div>
                          {rev.moderated_by_name ? <div>Bởi: {rev.moderated_by_name}</div> : null}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <Button
                        variant={rev.status === 'visible' ? 'danger-outline' : 'secondary'}
                        size="sm"
                        onClick={() => openModeration(rev)}
                      >
                        {rev.status === 'visible' ? (
                          <>
                            <EyeSlash size={14} aria-hidden="true" />
                            Ẩn đánh giá
                          </>
                        ) : (
                          <>
                            <Eye size={14} aria-hidden="true" />
                            Hiện lại
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="kiểm duyệt đánh giá" />}

      <Modal
        isOpen={Boolean(target)}
        onClose={() => setTarget(null)}
        title={target?.status === 'visible' ? 'Ẩn đánh giá này?' : 'Khôi phục hiển thị đánh giá?'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button
              variant={target?.status === 'visible' ? 'danger' : 'primary'}
              type="submit"
              form="moderate-review-form"
              disabled={busy}
            >
              {busy ? 'Đang lưu...' : target?.status === 'visible' ? 'Xác nhận ẩn' : 'Khôi phục hiển thị'}
            </Button>
          </>
        }
      >
        <form id="moderate-review-form" className="form-stack" onSubmit={handleModerate}>
          <div
            style={{
              padding: 'var(--space-3)',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-surface-subtle)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div className="text-xs text-muted">
              <strong>{target?.user_name}</strong> đánh giá cuốn <strong>{target?.book_title}</strong>
            </div>
            <p className="text-sm" style={{ marginTop: '0.3rem' }}>
              “{target?.comment}”
            </p>
          </div>

          <FormField id="mod-reason" label="Lý do kiểm duyệt" required error={reasonError}>
            <textarea
              id="mod-reason"
              className={`field__textarea ${reasonError ? 'field__textarea--error' : ''}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                target?.status === 'visible'
                  ? 'Ví dụ: Nội dung không liên quan đến cuốn sách / ngôn từ không phù hợp...'
                  : 'Ví dụ: Đã rà soát lại, nội dung hợp lệ...'
              }
              rows={3}
            />
          </FormField>
        </form>
      </Modal>
    </div>
  )
}
