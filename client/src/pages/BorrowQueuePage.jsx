import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MagnifyingGlass,
  CheckCircle,
  XCircle,
  ArrowUUpLeft,
  WarningCircle,
  Info,
} from '@phosphor-icons/react'
import { borrowService } from '../services/borrowService'
import { bookService } from '../services/bookService'
import { useAuth } from '../context/AuthContext'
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
import FormField from '../components/ui/FormField'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

const TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'reserved', label: 'Chờ nhận' },
  { key: 'borrowing', label: 'Đang mượn' },
  { key: 'overdue', label: 'Quá hạn' },
  { key: 'returned', label: 'Đã trả' },
  { key: 'rejected', label: 'Từ chối' },
  { key: 'cancelled', label: 'Đã hủy' },
]

export default function BorrowQueuePage() {
  const { user } = useAuth()
  const toast = useToast()
  const canProcess = user?.role === 'librarian'

  const [statusFilter, setStatusFilter] = useState(canProcess ? 'pending' : '')
  const [search, setSearch] = useState('')
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Approve modal state
  const [approveTarget, setApproveTarget] = useState(null)
  const [availableCopies, setAvailableCopies] = useState([])
  const [loadingCopies, setLoadingCopies] = useState(false)
  const [selectedCopyId, setSelectedCopyId] = useState('')
  const [pickupTarget, setPickupTarget] = useState(null)
  const [pickupAddress, setPickupAddress] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  // Return modal state
  const [returnTarget, setReturnTarget] = useState(null)
  const [returnCopyStatus, setReturnCopyStatus] = useState('available')
  const [returnNote, setReturnNote] = useState('')

  const loadBorrows = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await borrowService.getAllBorrows({ status: statusFilter, search })
      setRecords(res.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách phiếu mượn.')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search, user?.id, user?.role])

  useEffect(() => {
    const t = setTimeout(() => loadBorrows(), 160)
    return () => clearTimeout(t)
  }, [loadBorrows])

  const openApproveModal = (rec) => {
    setApproveTarget(rec)
    setActionError('')
    setSelectedCopyId('')
    setAvailableCopies([])
    setLoadingCopies(true)
  }

  useEffect(() => {
    if (!approveTarget) return
    let active = true
    bookService.getBookCopies(approveTarget.book_id).then(res => {
      if (!active) return
      const avail = (res.items || []).filter((c) => c.status === 'available')
      setAvailableCopies(avail)
      if (avail.length > 0) setSelectedCopyId(String(avail[0].id))
    }).catch(err => {
      if (active) setActionError(err.message)
    }).finally(() => {
      if (active) setLoadingCopies(false)
    })
    return () => { active = false }
  }, [approveTarget])

  const handleApprove = async (e) => {
    e.preventDefault()
    if (!selectedCopyId) {
      setActionError('Vui lòng chọn một bản sao còn sẵn để giao.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await borrowService.approveBorrow(approveTarget.id, {
        copy_id: Number(selectedCopyId),
      })
      toast.success(`Đã duyệt và giữ sách cho ${approveTarget.user_name}.`)
      setApproveTarget(null)
      setStatusFilter('reserved')
      if (statusFilter === 'reserved') await loadBorrows()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const openPickupModal = (rec) => {
    setPickupTarget(rec)
    setPickupAddress('')
    setActionError('')
  }

  const handlePickup = async (e) => {
    e.preventDefault()
    if (busy) return
    const trimmedAddress = pickupAddress.trim()
    if (!trimmedAddress) {
      setActionError('Vui lòng nhập địa chỉ do bạn đọc cung cấp.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await borrowService.confirmPickup(pickupTarget.id, {
        ...(pickupTarget?.reader_phone ? { phone: pickupTarget.reader_phone } : {}),
        address: trimmedAddress,
      })
      setPickupTarget(null)
      setStatusFilter('borrowing')
      if (statusFilter === 'borrowing') await loadBorrows()
      toast.success('Đã xác nhận giao sách. Hạn trả là 14 ngày kể từ hôm nay.')
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const openRejectModal = (rec) => {
    setRejectTarget(rec)
    setRejectReason('')
    setActionError('')
  }

  const handleReject = async (e) => {
    e.preventDefault()
    if (!rejectReason.trim()) {
      setActionError('Vui lòng nhập lý do từ chối.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await borrowService.rejectBorrow(rejectTarget.id, { reject_reason: rejectReason.trim() })
      toast.info(`Đã từ chối phiếu mượn của ${rejectTarget.user_name}.`)
      setRejectTarget(null)
      await loadBorrows()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const openReturnModal = (rec) => {
    setReturnTarget(rec)
    setReturnCopyStatus('available')
    setReturnNote('')
    setActionError('')
  }

  const handleReturn = async (e) => {
    e.preventDefault()
    setBusy(true)
    setActionError('')
    try {
      await borrowService.returnBorrow(returnTarget.id, {
        copy_status: returnCopyStatus,
        condition_note: returnNote.trim(),
      })
      toast.success(`Đã xác nhận nhận trả bản sao ${returnTarget.copy_barcode}.`)
      setReturnTarget(null)
      await loadBorrows()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">
            {canProcess ? 'Nghiệp vụ tại quầy' : 'Giám sát quản trị'}
          </div>
          <h1>{canProcess ? 'Duyệt mượn và nhận trả sách' : 'Lịch sử mượn trả toàn thư viện'}</h1>
          <p className="page-header__desc">
            {canProcess
              ? 'Duyệt giữ bản sao hoặc từ chối kèm lý do. Khi bạn đọc đến quầy, xác nhận giao sách trong mục Chờ nhận. Hạn trả là 14 ngày kể từ ngày giao.'
              : 'Quản trị viên xem lịch sử giao dịch mượn trả. Thao tác duyệt và nhận trả do Thủ thư thực hiện.'}
          </p>
        </div>
      </section>

      {!canProcess ? (
        <div className="alert alert--info" style={{ marginBottom: 'var(--space-5)' }}>
          <Info size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
          <span>Bạn đang ở chế độ xem lịch sử (Read-only) dành cho Quản trị viên.</span>
        </div>
      ) : null}

      <div className="tabs" role="tablist" aria-label="Lọc trạng thái phiếu mượn">
        {TABS.map((tab) => (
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
          <label htmlFor="borrow-search" className="sr-only">
            Tìm theo tên bạn đọc, đầu sách hoặc mã vạch
          </label>
          <input
            id="borrow-search"
            type="search"
            className="field__input"
            placeholder="Tìm theo bạn đọc, email, tên sách hoặc mã vạch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBorrows} />
      ) : records.length === 0 ? (
        <EmptyState
          title="Không có phiếu mượn phù hợp"
          description="Thử chuyển sang tab trạng thái khác hoặc xóa từ khóa tìm kiếm."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Bạn đọc</th>
                <th>Đầu sách &amp; Mã vạch</th>
                <th>Trạng thái</th>
                <th>Mốc thời gian</th>
                <th>Ghi chú / Người xử lý</th>
                {canProcess ? <th>Thao tác</th> : null}
              </tr>
            </thead>
            <tbody>
              {records.map((rec) => {
                const eff = getEffectiveBorrowStatus(rec)
                const meta = BORROW_STATUS_META[eff] || { label: eff, tone: 'neutral' }
                return (
                  <tr key={rec.id}>
                    <td className="mono">#{rec.id}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{rec.user_name}</div>
                      <div className="text-xs text-muted">{rec.user_email}</div>
                      {rec.reader_phone ? <div className="text-xs text-muted">{rec.reader_phone}</div> : null}
                    </td>
                    <td>
                      <Link to={`/books/${rec.book_id}`} style={{ fontWeight: 600 }}>
                        {rec.book_title}
                      </Link>
                      {rec.pickup_date && <div className="text-xs">Ngày lấy sách: {formatDate(rec.pickup_date)}</div>}
                      {rec.reader_note && <div className="text-xs text-muted">Ghi chú: {rec.reader_note}</div>}
                      <div className="text-xs text-muted">
                        Bản sao:{' '}
                        {rec.copy_barcode ? (
                          <span className="mono" style={{ fontWeight: 600, color: 'var(--color-text)' }}>
                            {rec.copy_barcode}
                          </span>
                        ) : (
                          'Chưa gán'
                        )}
                      </div>
                    </td>
                    <td>
                      <Badge
                        tone={meta.tone}
                        icon={eff === 'overdue' ? <WarningCircle size={13} weight="fill" /> : null}
                      >
                        {meta.label}
                      </Badge>
                    </td>
                    <td className="text-xs">
                      <div>Yêu cầu: {formatDateTime(rec.request_date)}</div>
                      {rec.status === 'reserved' && <div>Giữ đến: {formatDateTime(rec.hold_until)}</div>}
                      {rec.received_at && <div>Đã giao: {formatDateTime(rec.received_at)}</div>}
                      {rec.due_date ? (
                        <div style={{ color: eff === 'overdue' ? 'var(--color-danger)' : undefined, fontWeight: eff === 'overdue' ? 600 : 400 }}>
                          Hạn trả: {formatDate(rec.due_date)}
                        </div>
                      ) : null}
                      {rec.return_date ? <div>Đã trả: {formatDate(rec.return_date)}</div> : null}
                    </td>
                    <td className="text-xs" style={{ maxWidth: '220px' }}>
                      {rec.reject_reason ? (
                        <div style={{ color: 'var(--color-danger)' }}>{rec.status === 'cancelled' ? 'Hủy' : 'Từ chối'}: {rec.reject_reason}</div>
                      ) : null}
                      {rec.pickup_phone ? <div>SĐT nhận: {rec.pickup_phone}</div> : null}
                      {rec.pickup_address ? <div>Địa chỉ: {rec.pickup_address}</div> : null}
                      {rec.processed_by_name ? (
                        <div className="text-muted">Xử lý: {rec.processed_by_name}</div>
                      ) : !rec.reject_reason && !rec.pickup_phone && !rec.pickup_address ? (
                        <span className="text-muted">—</span>
                      ) : null}
                    </td>
                    {canProcess ? (
                      <td>
                        <div className="table-actions">
                          {rec.status === 'pending' ? (
                            <>
                              <Button variant="primary" size="sm" onClick={() => openApproveModal(rec)}>
                                <CheckCircle size={14} aria-hidden="true" />
                                Duyệt giữ sách
                              </Button>
                              <Button variant="danger-outline" size="sm" onClick={() => openRejectModal(rec)}>
                                <XCircle size={14} aria-hidden="true" />
                                Từ chối
                              </Button>
                            </>
                          ) : rec.status === 'reserved' ? (
                            <Button variant="primary" size="sm" onClick={() => openPickupModal(rec)}>
                              Xác nhận giao sách
                            </Button>
                          ) : rec.status === 'borrowing' ? (
                            <Button variant="accent" size="sm" onClick={() => openReturnModal(rec)}>
                              <ArrowUUpLeft size={14} aria-hidden="true" />
                              Nhận trả
                            </Button>
                          ) : (
                            <span className="text-xs text-muted">Đã đóng</span>
                          )}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* APPROVE MODAL */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Duyệt phiếu và giữ bản sao"
        footer={
          <>
            <Button variant="secondary" onClick={() => setApproveTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="approve-borrow-form"
              disabled={busy || loadingCopies || availableCopies.length === 0}
            >
              {busy ? 'Đang xử lý...' : 'Xác nhận giữ sách'}
            </Button>
          </>
        }
      >
        <form id="approve-borrow-form" className="form-stack" onSubmit={handleApprove}>
          <div className="meta-list">
            <div>
              <div className="meta-item__label">Bạn đọc</div>
              <div className="meta-item__value">{approveTarget?.user_name}</div>
            </div>
            <div>
              <div className="meta-item__label">Đầu sách</div>
              <div className="meta-item__value">{approveTarget?.book_title}</div>
            </div>
          </div>

          {actionError ? (
            <div className="alert alert--danger" role="alert">
              <WarningCircle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          ) : null}

          <FormField
            id="approve-copy"
            label="Chọn mã vạch bản sao còn sẵn"
            required
            hint="Chỉ hiển thị các bản sao thuộc đúng đầu sách đang ở trạng thái sẵn sàng."
          >
            {loadingCopies ? (
              <div className="skeleton" style={{ height: '40px' }} />
            ) : availableCopies.length === 0 ? (
              <div className="alert alert--warning">
                Hiện không còn bản sao sẵn sàng cho đầu sách này. Bạn có thể từ chối phiếu hoặc nhập thêm bản sao.
              </div>
            ) : (
              <select
                id="approve-copy"
                className="field__select mono"
                value={selectedCopyId}
                onChange={(e) => setSelectedCopyId(e.target.value)}
              >
                {availableCopies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.barcode} {c.condition_note ? `— ${c.condition_note}` : ''}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <p className="text-sm text-muted">Giữ sách đến hết ngày kế tiếp ngày hẹn lấy. Hạn trả được tính khi giao sách.</p>
        </form>
      </Modal>

      {/* PICKUP MODAL */}
      <Modal
        isOpen={Boolean(pickupTarget)}
        onClose={() => { if (!busy) setPickupTarget(null) }}
        title="Giao sách cho bạn đọc"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPickupTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="pickup-borrow-form" disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Xác nhận bạn đọc đã nhận sách'}
            </Button>
          </>
        }
      >
        <form id="pickup-borrow-form" className="form-stack" onSubmit={handlePickup} noValidate>
          <div className="meta-list">
            <div>
              <div className="meta-item__label">Bạn đọc</div>
              <div className="meta-item__value">{pickupTarget?.user_name}</div>
            </div>
            <div>
              <div className="meta-item__label">Đầu sách · Mã vạch</div>
              <div className="meta-item__value">
                {pickupTarget?.book_title} · <span className="mono">{pickupTarget?.copy_barcode}</span>
              </div>
            </div>
          </div>

          {actionError ? (
            <div className="alert alert--danger" role="alert">
              <WarningCircle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          ) : null}

          <FormField
            id="pickup-email"
            label="Gmail"
            hint="Tự động lấy từ tài khoản bạn đọc tạo phiếu mượn."
          >
            <input
              id="pickup-email"
              className="field__input"
              type="email"
              value={pickupTarget?.user_email || ''}
              readOnly
            />
          </FormField>

          <FormField
            id="pickup-phone"
            label="Số điện thoại"
            hint="Tự động lấy từ thông tin tài khoản bạn đọc tạo phiếu mượn."
          >
            <input
              id="pickup-phone"
              className="field__input"
              type="tel"
              value={pickupTarget?.reader_phone || 'Chưa cập nhật'}
              readOnly
            />
          </FormField>

          <FormField
            id="pickup-address"
            label="Địa chỉ bạn đọc"
            required
            hint="Bắt buộc bạn đọc đọc trực tiếp cho thủ thư nhập."
          >
            <input
              id="pickup-address"
              className="field__input"
              name="address"
              maxLength={255}
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              required
              placeholder="Ví dụ: Số 12, đường Nguyễn Trãi, Hà Nội"
            />
          </FormField>
        </form>
      </Modal>

      {/* REJECT MODAL */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Từ chối yêu cầu mượn"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="danger" type="submit" form="reject-borrow-form" disabled={busy}>
              {busy ? 'Đang lưu...' : 'Xác nhận từ chối'}
            </Button>
          </>
        }
      >
        <form id="reject-borrow-form" className="form-stack" onSubmit={handleReject}>
          <p className="text-sm text-muted">
            Bạn đọc <strong>{rejectTarget?.user_name}</strong> yêu cầu mượn{' '}
            <strong>{rejectTarget?.book_title}</strong>. Lý do từ chối sẽ được hiển thị cho bạn đọc.
          </p>
          <FormField id="reject-reason" label="Lý do từ chối" required error={actionError}>
            <textarea
              id="reject-reason"
              className={`field__textarea ${actionError ? 'field__textarea--error' : ''}`}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Ví dụ: Bản sách cuối cùng đang bảo trì gáy sách..."
              rows={3}
            />
          </FormField>
        </form>
      </Modal>

      {/* RETURN MODAL */}
      <Modal
        isOpen={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Xác nhận nhận trả sách"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReturnTarget(null)} disabled={busy}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="return-borrow-form" disabled={busy}>
              {busy ? 'Đang lưu...' : 'Hoàn tất nhận trả'}
            </Button>
          </>
        }
      >
        <form id="return-borrow-form" className="form-stack" onSubmit={handleReturn}>
          <div className="meta-list">
            <div>
              <div className="meta-item__label">Đầu sách</div>
              <div className="meta-item__value">{returnTarget?.book_title}</div>
            </div>
            <div>
              <div className="meta-item__label">Mã bản sao</div>
              <div className="meta-item__value mono">{returnTarget?.copy_barcode}</div>
            </div>
            <div>
              <div className="meta-item__label">Bạn đọc</div>
              <div className="meta-item__value">{returnTarget?.user_name}</div>
            </div>
          </div>

          {actionError ? (
            <div className="alert alert--danger" role="alert">
              <span>{actionError}</span>
            </div>
          ) : null}

          <FormField
            id="return-status"
            label="Tình trạng bản sao khi nhận lại"
            required
            hint="Trạng thái này sẽ được cập nhật trực tiếp lên bản sao vật lý trong kho."
          >
            <select
              id="return-status"
              className="field__select"
              value={returnCopyStatus}
              onChange={(e) => setReturnCopyStatus(e.target.value)}
            >
              <option value="available">Nguyên vẹn — Sẵn sàng cho mượn lại (available)</option>
              <option value="damaged">Hư hỏng — Cần sửa chữa (damaged)</option>
              <option value="lost">Mất sách — Đánh dấu thất lạc (lost)</option>
            </select>
          </FormField>

          <FormField id="return-note" label="Ghi chú kiểm tra (tùy chọn)">
            <input
              id="return-note"
              className="field__input"
              value={returnNote}
              onChange={(e) => setReturnNote(e.target.value)}
              placeholder="Ví dụ: Bìa hơi quăn góc nhưng vẫn đọc tốt..."
            />
          </FormField>
        </form>
      </Modal>
    </div>
  )
}
