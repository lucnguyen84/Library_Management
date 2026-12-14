export function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(value) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatReviewDate(review) {
  if (!review) return '—'
  const createdMs = review.created_at ? new Date(review.created_at).getTime() : NaN
  const updatedMs = review.updated_at ? new Date(review.updated_at).getTime() : NaN
  const isEdited = Number.isFinite(createdMs) && Number.isFinite(updatedMs) && updatedMs > createdMs
  const targetDate = isEdited ? review.updated_at : (review.created_at || review.updated_at)
  const formatted = formatDate(targetDate)
  return isEdited ? `Đã sửa ${formatted}` : formatted
}

export function toInputDate(date = new Date()) {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDaysToToday(days = 14) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toInputDate(d)
}

export function isBorrowOverdue(record) {
  if (!record || record.status !== 'borrowing' || !record.due_date) return false
  const today = toInputDate(new Date())
  const dueStr = String(record.due_date).slice(0, 10)
  return dueStr < today
}

export function getEffectiveBorrowStatus(record) {
  if (isBorrowOverdue(record)) return 'overdue'
  return record.status
}

export const BORROW_STATUS_META = {
  reserved: { label: 'Chờ nhận sách', tone: 'info' },
  pending: { label: 'Chờ duyệt', tone: 'warning' },
  borrowing: { label: 'Đang mượn', tone: 'info' },
  overdue: { label: 'Quá hạn', tone: 'danger' },
  returned: { label: 'Đã trả', tone: 'success' },
  rejected: { label: 'Từ chối', tone: 'danger' },
  cancelled: { label: 'Đã hủy', tone: 'neutral' },
}

export const COPY_STATUS_META = {
  available: { label: 'Sẵn sàng', tone: 'success' },
  reserved: { label: 'Đang giữ chỗ', tone: 'warning' },
  borrowed: { label: 'Đang cho mượn', tone: 'info' },
  damaged: { label: 'Hư hỏng', tone: 'warning' },
  lost: { label: 'Mất sách', tone: 'danger' },
}

export const ROLE_META = {
  member: { label: 'Bạn đọc', tone: 'neutral' },
  librarian: { label: 'Thủ thư', tone: 'info' },
  admin: { label: 'Quản trị viên', tone: 'warning' },
}

export const USER_STATUS_META = {
  active: { label: 'Đang hoạt động', tone: 'success' },
  locked: { label: 'Đã khóa', tone: 'danger' },
}

export const REVIEW_STATUS_META = {
  visible: { label: 'Đang hiển thị', tone: 'success' },
  hidden: { label: 'Đã ẩn', tone: 'neutral' },
}
