import React, { useCallback, useState } from 'react'
import useResource from '../hooks/useResource'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link } from 'react-router-dom'
import {
  Books,
  WarningCircle,
  XCircle,
  Clock,
  CheckCircle,
  BookOpen,
} from '@phosphor-icons/react'
import { borrowService } from '../services/borrowService'
import { useToast } from '../context/ToastContext'
import {
  BORROW_STATUS_META,
  formatDate,
  formatDateTime,
  getEffectiveBorrowStatus,
} from '../utils/formatters'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import LoanDetails from '../components/LoanDetails'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

const STATUS_TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'reserved', label: 'Chờ nhận' },
  { key: 'borrowing', label: 'Đang mượn' },
  { key: 'overdue', label: 'Quá hạn' },
  { key: 'returned', label: 'Đã trả' },
  { key: 'rejected', label: 'Từ chối' },
  { key: 'cancelled', label: 'Đã hủy' },
]

export default function MyBorrowsPage() {
  const toast = useToast()
  const [statusFilter, setStatusFilter] = useState('')

  const [cancelTarget, setCancelTarget] = useState(null)
  const [detail, setDetail] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const fetchData = useCallback(signal =>
    borrowService.getMyBorrows({ status: statusFilter }, signal), [statusFilter])
  const { data, loading, error, reload: loadBorrows } = useResource(fetchData, 'Không thể tải danh sách phiếu mượn.')
  const records = data?.items || []
  const summary = data?.summary || { activeCount: 0, maxActive: 5, overdueCount: 0 }

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      await borrowService.cancelBorrow(cancelTarget.id)
      toast.info(`Đã hủy phiếu yêu cầu mượn "${cancelTarget.book_title}".`)
      setCancelTarget(null)
      await loadBorrows()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setCancelling(false)
    }
  }

  const list = usePagination(records, [statusFilter])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow"></div>
          <h1>Phiếu mượn của tôi</h1>
        </div>
        <Link to="/" className="btn btn--primary">
          <Books size={16} aria-hidden="true" />
          Tìm sách để mượn
        </Link>
      </section>

      <div className="stats-grid" style={{ marginBottom: 'var(--space-5)' }}>
        <div className="stat-card">
          <div className="stat-card__top">
            <span>Hạn mức phiếu đang mở</span>
            <BookOpen size={18} aria-hidden="true" />
          </div>
          <div className="stat-card__value">
            {summary.activeCount} / {summary.maxActive}
          </div>
          <div className="stat-card__sub">Tính gộp phiếu chờ duyệt, chờ nhận và đang mượn</div>
        </div>

        <div className="stat-card">
          <div className="stat-card__top">
            <span>Sách quá hạn</span>
            <WarningCircle
              size={18}
              color={summary.overdueCount > 0 ? 'var(--color-danger)' : undefined}
              aria-hidden="true"
            />
          </div>
          <div
            className="stat-card__value"
            style={{ color: summary.overdueCount > 0 ? 'var(--color-danger)' : undefined }}
          >
            {summary.overdueCount}
          </div>
          <div className="stat-card__sub">
            {summary.overdueCount > 0
              ? 'Vui lòng hoàn trả tại quầy để tiếp tục mượn sách mới'
              : 'Tuyệt vời! Bạn không có sách nào quá hạn'}
          </div>
        </div>
      </div>

      {summary.overdueCount > 0 ? (
        <div className="alert alert--danger" role="alert" style={{ marginBottom: 'var(--space-5)' }}>
          <WarningCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
          <div>
            <strong>Bạn đang có {summary.overdueCount} cuốn sách quá hạn trả.</strong> Hệ thống tạm khóa quyền gửi yêu
            cầu mượn mới cho đến khi thủ thư xác nhận đã nhận lại sách.
          </div>
        </div>
      ) : null}

      <div className="tabs" role="tablist" aria-label="Lọc phiếu mượn theo trạng thái">
        {STATUS_TABS.map((tab) => (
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

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBorrows} />
      ) : records.length === 0 ? (
        <EmptyState
          title="Chưa có phiếu mượn nào"
          description={
            statusFilter
              ? 'Không có phiếu nào thuộc trạng thái đang chọn.'
              : 'Hãy vào danh mục sách và gửi yêu cầu mượn cuốn sách bạn quan tâm.'
          }
          action={
            <Link to="/" className="btn btn--primary">
              Khám phá danh mục sách
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table my-borrows-table">
            <thead>
              <tr>
                <th>Đầu sách</th>
                <th>Mã bản sao</th>
                <th>Trạng thái</th>
                <th>Ngày yêu cầu</th>
                <th>Hạn trả / Ngày trả</th>
                <th>Ghi chú của thủ thư</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((rec) => {
                const eff = getEffectiveBorrowStatus(rec)
                const meta = BORROW_STATUS_META[eff] || { label: eff, tone: 'neutral' }
                return (
                  <tr key={rec.id}>
                    <td>
                      <Link to={`/books/${rec.book_id}`} style={{ fontWeight: 600 }}>
                        {rec.book_title}
                      </Link>
                      {rec.pickup_date && <div className="text-xs">Ngày lấy sách: {formatDate(rec.pickup_date)}</div>}
                      {rec.reader_note && <div className="text-xs text-muted">Ghi chú: {rec.reader_note}</div>}
                      <div className="text-xs text-muted">{rec.book_author}</div>
                    </td>
                    <td>
                      {rec.copy_barcode ? (
                        <span className="mono" style={{ fontWeight: 600 }}>
                          {rec.copy_barcode}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      <Badge
                        tone={meta.tone}
                        icon={
                          eff === 'overdue' ? (
                            <WarningCircle size={13} weight="fill" />
                          ) : eff === 'returned' ? (
                            <CheckCircle size={13} weight="fill" />
                          ) : eff === 'pending' ? (
                            <Clock size={13} />
                          ) : null
                        }
                      >
                        {meta.label}
                      </Badge>
                    </td>
                    <td className="text-sm">{formatDateTime(rec.request_date)}</td>
                    <td className="text-sm">
                      {rec.due_date ? (
                        <div style={{ color: eff === 'overdue' ? 'var(--color-danger)' : undefined, fontWeight: eff === 'overdue' ? 600 : 400 }}>
                          Hạn: {formatDate(rec.due_date)}
                        </div>
                      ) : (
                        <span className="text-muted">{rec.status === 'reserved' ? 'Hạn giữ phiếu mượn: ' + formatDateTime(rec.hold_until) : 'Chưa gán'}</span>
                      )}
                      {rec.return_date ? (
                        <div className="text-xs text-muted">Trả: {formatDate(rec.return_date)}</div>
                      ) : null}
                    </td>
                    <td className="text-sm" style={{ maxWidth: '240px' }}>
                      {rec.reject_reason ? (
                        <span style={{ color: 'var(--color-danger)' }}>{rec.status === 'cancelled' ? 'Lý do hủy' : 'Lý do từ chối'}: {rec.reject_reason}</span>
                      ) : rec.staff_note ? (
                        <span style={{ overflowWrap: 'anywhere' }}>{rec.staff_note}</span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td>
                      <div className="my-borrows-actions">
                        <Button variant="secondary" size="sm" aria-label={`Chi tiết phiếu #${rec.id}`} onClick={() => setDetail(rec)}>
                          Chi tiết
                        </Button>
                        {rec.status === 'returned' && (
                          <Link to={`/books/${rec.book_id}#reviews`} className="btn btn--sm btn--accent">
                            Viết / xem đánh giá
                          </Link>
                        )}
                        {rec.status === 'pending' && (
                          <Button variant="danger-outline" size="sm" onClick={() => setCancelTarget(rec)}>
                            <XCircle size={14} aria-hidden="true" />
                            Hủy phiếu
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="phiếu mượn của tôi" />}

      {detail && (
        <Modal isOpen size="lg" title={`Chi tiết phiếu #${detail.id}`} onClose={() => setDetail(null)}
          footer={<>
            <Button variant="secondary" onClick={() => setDetail(null)}>Đóng</Button>
            <Link to={`/books/${detail.book_id}`} className="btn btn--primary">Xem sách</Link>
          </>}>
          <LoanDetails loan={detail} />
        </Modal>
      )}

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Hủy yêu cầu mượn sách?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)} disabled={cancelling}>
              Giữ lại
            </Button>
            <Button variant="danger" onClick={handleConfirmCancel} disabled={cancelling}>
              {cancelling ? 'Đang hủy...' : 'Xác nhận hủy phiếu'}
            </Button>
          </>
        }
      >
        <p className="text-muted">
          Bạn muốn hủy phiếu yêu cầu mượn cuốn <strong>{cancelTarget?.book_title}</strong>? Thao tác này không thể hoàn
          tác, nhưng bạn có thể gửi lại yêu cầu mới nếu sách còn bản sẵn.
        </p>
      </Modal>
    </div>
  )
}
