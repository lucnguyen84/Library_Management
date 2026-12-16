import React, { useCallback, useEffect, useState } from 'react'
import useResource from '../hooks/useResource'
import Pagination, { usePagination } from '../components/ui/Pagination'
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
  COPY_STATUS_META,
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
  const [detail, setDetail] = useState(null)
  const [extension, setExtension] = useState(null)

  // Approve modal state
  const [approveTarget, setApproveTarget] = useState(null)
  const [availableCopies, setAvailableCopies] = useState([])
  const [loadingCopies, setLoadingCopies] = useState(false)
  const [selectedCopyId, setSelectedCopyId] = useState('')
  const [pickupTarget, setPickupTarget] = useState(null)
  const [pickupAddress, setPickupAddress] = useState('')
  const [pickupPhone, setPickupPhone] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  // Return modal state
  const [returnTarget, setReturnTarget] = useState(null)
  const [returnCopyStatus, setReturnCopyStatus] = useState('available')
  const [returnNote, setReturnNote] = useState('')

  const fetchData = useCallback(signal =>
    borrowService.getAllBorrows({ status: statusFilter, search }, signal), [statusFilter, search, user?.id, user?.role])
  const { data, loading, error, reload: loadBorrows } = useResource(fetchData, 'Không thể tải danh sách phiếu mượn.', 160)
  const records = data?.items || []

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
    setPickupPhone(rec.reader_phone?.trim() || '')
    setPickupAddress('')
    setActionError('')
  }

  const handlePickup = async (e) => {
    e.preventDefault()
    if (busy) return
    const trimmedAddress = pickupAddress.trim()
    if (!pickupPhone.trim()) {
      setActionError('Vui lòng nhập số điện thoại của bạn đọc.')
      return
    }
    if (!trimmedAddress) {
      setActionError('Vui lòng nhập địa chỉ do bạn đọc cung cấp.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await borrowService.confirmPickup(pickupTarget.id, {
        phone: pickupPhone.trim(),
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

  const openExtension = (rec) => {
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
    const base = Date.parse(rec.due_date > today ? rec.due_date : today)
    const addDays = days => new Date(base + days * 86400000).toISOString().slice(0, 10)
    setExtension({ rec, min: addDays(1), date: addDays(14) })
    setActionError('')
    setDetail(null)
  }

  const handleExtension = async (e) => {
    e.preventDefault()
    setBusy(true)
    setActionError('')
    try {
      await borrowService.extendBorrow(extension.rec.id, extension.date)
      toast.success(`Đã gia hạn phiếu #${extension.rec.id} đến ${formatDate(extension.date)}.`)
      setExtension(null)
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

  const list = usePagination(records, [statusFilter, search])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">
            {canProcess ? 'Nghiệp vụ tại quầy' : 'Giám sát quản trị'}
          </div>
          <h1>{canProcess ? 'Duyệt mượn và nhận trả sách' : 'Lịch sử mượn trả toàn thư viện'}</h1>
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
                <th>Đầu sách</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((rec) => {
                const eff = getEffectiveBorrowStatus(rec)
                const meta = BORROW_STATUS_META[eff] || { label: eff, tone: 'neutral' }
                return (
                  <tr key={rec.id}>
                    <td className="mono">#{rec.id}</td>
                    <td>{rec.user_name}</td>
                    <td><Link to={`/books/${rec.book_id}`}>{rec.book_title}</Link></td>
                    <td><Badge tone={meta.tone}>{meta.label}</Badge></td>
                    <td><Button variant="secondary" size="sm" aria-label={`Chi tiết phiếu #${rec.id}`} onClick={() => setDetail(rec)}>Chi tiết</Button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="phiếu mượn trả" />}

      {detail && (
        <Modal isOpen size="lg" onClose={() => setDetail(null)} title={`Chi tiết phiếu #${detail.id}`}
          footer={<div className="table-actions">
            <Button variant="secondary" onClick={() => setDetail(null)}>Đóng</Button>
            {canProcess && (<>
            {detail.status === 'pending' ? (
              <>
                <Button variant="primary" size="sm" onClick={() => { setDetail(null); openApproveModal(detail) }}>
                  <CheckCircle size={14} aria-hidden="true" />
                  Duyệt giữ sách
                </Button>
                <Button variant="danger-outline" size="sm" onClick={() => { setDetail(null); openRejectModal(detail) }}>
                  <XCircle size={14} aria-hidden="true" />
                  Từ chối
                </Button>
              </>
            ) : detail.status === 'reserved' ? (
              <Button variant="primary" size="sm" onClick={() => { setDetail(null); openPickupModal(detail) }}>
                Xác nhận giao sách
              </Button>
            ) : detail.status === 'borrowing' ? (
              <>
              <Button variant="secondary" size="sm" onClick={() => openExtension(detail)}>Gia hạn</Button>
              <Button variant="accent" size="sm" onClick={() => { setDetail(null); openReturnModal(detail) }}>
                <ArrowUUpLeft size={14} aria-hidden="true" />
                Nhận trả
              </Button>
              </>
            ) : (
              null
            )}

            </>)}
          </div>}>
          <dl className="meta-list loan-details">
            {[
              ['Đầu sách', detail.book_title], ['Tác giả', detail.book_author],
              ['Mã vạch bản sao', detail.copy_barcode || 'Chưa gán'],
              ['Tình trạng bản sao hiện tại', COPY_STATUS_META[detail.copy_status]?.label],
              ['Trạng thái phiếu', BORROW_STATUS_META[getEffectiveBorrowStatus(detail)]?.label],
              ['Bạn đọc', detail.user_name], ['Email', detail.user_email], ['Điện thoại', detail.reader_phone],
              ['Ngày yêu cầu', formatDateTime(detail.request_date)], ['Ngày hẹn lấy', formatDate(detail.pickup_date)],
              ['Ngày duyệt', formatDateTime(detail.approved_date)], ['Giữ đến', formatDateTime(detail.hold_until)],
              ['Ngày giao', formatDateTime(detail.received_at)], ['Hạn trả', formatDate(detail.due_date)],
              ['Ngày trả', formatDateTime(detail.return_date)], ['Điện thoại khi nhận', detail.pickup_phone],
              ['Địa chỉ khi nhận', detail.pickup_address], ['Ghi chú của bạn đọc', detail.reader_note],
              ['Người xử lý', detail.processed_by_name],
              ...(detail.reject_reason ? [[detail.status === 'cancelled' ? 'Lý do hủy' : 'Lý do từ chối', detail.reject_reason]] : []),
            ].map(([label, value]) => <div key={label}>
              <dt className="meta-item__label">{label}</dt>
              <dd className="meta-item__value">{value || '—'}</dd>
            </div>)}
          </dl>
        </Modal>
      )}
      {extension && (
        <Modal isOpen title={`Gia hạn phiếu #${extension.rec.id}`} onClose={() => !busy && setExtension(null)}
          footer={<>
            <Button variant="secondary" disabled={busy} onClick={() => setExtension(null)}>Hủy</Button>
            <Button type="submit" form="extend-loan" disabled={busy}>{busy ? 'Đang lưu…' : 'Xác nhận gia hạn'}</Button>
          </>}>
          <form id="extend-loan" className="form-stack" onSubmit={handleExtension}>
            <div>
              <strong>{extension.rec.book_title}</strong>
              <div>{extension.rec.user_name} · {extension.rec.copy_barcode}</div>
            </div>
            <div>Hạn trả hiện tại: <strong>{formatDate(extension.rec.due_date)}</strong></div>
            <FormField id="extended-date" label="Hạn trả mới" required error={actionError}>
              <input id="extended-date" className="field__input" type="date" required disabled={busy}
                min={extension.min} value={extension.date}
                onChange={e => setExtension({ ...extension, date: e.target.value })} />
            </FormField>
          </form>
        </Modal>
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

          <p className="text-sm text-muted">Giữ sách đến hết ngày hẹn lấy. Nếu duyệt trong ngày hẹn, sách được giữ 24 giờ từ lúc duyệt.</p>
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
              <div className="meta-item__label">Đầu sách</div>
              <div className="meta-item__value">{pickupTarget?.book_title}</div>
              <div className="text-xs text-muted">Mã vạch <span className="mono">{pickupTarget?.copy_barcode}</span></div>
            </div>
          </div>

          {actionError ? (
            <div className="alert alert--danger" role="alert">
              <WarningCircle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{actionError}</span>
            </div>
          ) : null}

          <div className="pickup-contact-fields">
          <FormField
            id="pickup-email"
            label="Email bạn đọc"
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
            required
          >
            <input
              id="pickup-phone"
              className="field__input"
              type="tel"
              value={pickupPhone}
              onChange={e => setPickupPhone(e.target.value)}
              readOnly={Boolean(pickupTarget?.reader_phone?.trim())}
              placeholder="Nhập số điện thoại"
              maxLength={20}
              required
            />
          </FormField>
          </div>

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
