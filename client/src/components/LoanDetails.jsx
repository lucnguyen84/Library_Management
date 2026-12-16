import React from 'react'
import {
  BORROW_STATUS_META, COPY_STATUS_META, formatDate, formatDateTime, getEffectiveBorrowStatus,
} from '../utils/formatters'

export default function LoanDetails({ loan }) {
  const fields = [
    ['Đầu sách', loan.book_title],
    ['Tác giả', loan.book_author],
    ['Mã vạch bản sao', loan.copy_barcode || 'Chưa gán'],
    ['Bạn đọc', loan.user_name],
    ['Điện thoại bạn đọc', loan.pickup_phone || loan.reader_phone || 'Chưa cập nhật'],
    ['Email bạn đọc', loan.user_email],
    ['Thủ thư xử lý', loan.processed_by_name],
    ['Điện thoại thủ thư', loan.processed_by_phone || (loan.processed_by_name && 'Chưa cập nhật')],
    ['Trạng thái phiếu', BORROW_STATUS_META[getEffectiveBorrowStatus(loan)]?.label],
    ['Ngày yêu cầu', formatDateTime(loan.request_date)],
    ['Ngày duyệt', formatDateTime(loan.approved_date)],
    ['Ngày hẹn lấy', formatDate(loan.pickup_date)],
    ['Ngày giao', formatDateTime(loan.received_at)],
    ['Hạn trả', formatDate(loan.due_date)],
    ['Thời gian trả thực tế', formatDateTime(loan.return_date)],
    ['Hạn giữ phiếu mượn', formatDateTime(loan.hold_until)],
    ['Tình trạng bản sao', COPY_STATUS_META[loan.copy_status]?.label],
    ['Địa chỉ bạn đọc', loan.pickup_address],
    ['Ghi chú của bạn đọc', loan.reader_note, 'loan-details__note'],
    ['Ghi chú của thủ thư', loan.staff_note, 'loan-details__note'],
  ]
  if (loan.reject_reason) {
    fields.push([loan.status === 'cancelled' ? 'Lý do hủy' : 'Lý do từ chối', loan.reject_reason, 'loan-details__reason'])
  }
  return (
    <dl className="meta-list loan-details">
      {fields.map(([label, value, className]) => (
        <div key={label} className={className}>
          <dt className="meta-item__label">{label}</dt>
          <dd className="meta-item__value">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
