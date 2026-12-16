import { AppError } from '../utils/appError.js'

// The loan and its physical copy must change together, even if two desks
// process the same request or select the same barcode at the same time.
async function processLoan(pool, id, expectedStatus, change) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [[loan]] = await connection.execute(
      'SELECT user_id, book_id, copy_id, status, hold_until > NOW() AS within_hold FROM borrow_records WHERE id = ? FOR UPDATE', [id]
    )
    if (!loan) throw new AppError('Không tìm thấy phiếu mượn.', 404)
    if (loan.status !== expectedStatus) throw new AppError('Trạng thái phiếu đã thay đổi. Vui lòng tải lại.', 409)
    await change(connection, loan)
    await connection.commit()
    return { id }
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

export async function expireReservations(pool) {
  await pool.execute(
    `UPDATE borrow_records r JOIN book_copies c ON c.id = r.copy_id
     SET r.status = 'cancelled', r.copy_id = NULL, r.approved_date = NULL,
         r.reject_reason = 'Đã hết thời gian giữ sách.', c.status = 'available'
     WHERE r.status = 'reserved' AND r.hold_until <= NOW() AND c.status = 'reserved'`
  )
}

export function approveLoan(pool, id, staffId, copyId) {
  return processLoan(pool, id, 'pending', async (connection, loan) => {
    // Serialize approvals for the same title before taking the queue snapshot.
    const [available] = await connection.execute(
      "SELECT id FROM book_copies WHERE book_id = ? AND status = 'available' ORDER BY id FOR UPDATE",
      [loan.book_id]
    )
    if (!available.length) throw new AppError('Đầu sách đã hết bản sẵn sàng. Bạn có thể từ chối phiếu kèm lý do.', 409)
    const [ahead] = await connection.execute(
      `SELECT older.id FROM borrow_records older JOIN borrow_records current_loan ON current_loan.id = ?
       WHERE older.book_id = current_loan.book_id AND older.status = 'pending'
         AND (older.request_date, older.id) < (current_loan.request_date, current_loan.id)
         AND (older.pickup_date IS NULL OR older.pickup_date >= CURRENT_DATE)
       ORDER BY older.request_date, older.id`, [id]
    )
    if (ahead.length >= available.length) {
      throw new AppError(`Chỉ còn ${available.length} bản sẵn sàng. Vui lòng xử lý phiếu #${ahead[0].id} gửi trước cho đầu sách này.`, 409)
    }
    const [copy] = await connection.execute(
      "UPDATE book_copies SET status = 'reserved' WHERE id = ? AND book_id = ? AND status = 'available'",
      [copyId, loan.book_id]
    )
    if (!copy.affectedRows) throw new AppError('Bản sao phải thuộc đầu sách này và còn sẵn để giao.', 409)
    const [result] = await connection.execute(
      `UPDATE borrow_records SET status = 'reserved', copy_id = ?, approved_date = NOW(),
       hold_until = DATE_ADD(CASE WHEN pickup_date > CURRENT_DATE THEN TIMESTAMP(pickup_date)
                                  ELSE NOW() END, INTERVAL 24 HOUR), processed_by = ?
       WHERE id = ? AND (pickup_date IS NULL OR pickup_date >= CURRENT_DATE)`,
      [copyId, staffId, id]
    )
    if (!result.affectedRows) throw new AppError('Ngày hẹn đã qua thời gian giữ sách. Vui lòng từ chối kèm lý do.', 409)
  })
}

export function confirmPickup(pool, id, staffId, phone, address) {
  if (!address) {
    throw new AppError('Vui lòng nhập địa chỉ của bạn đọc.', 400)
  }
  if (phone && (!/^[0-9+()\s-]{8,20}$/.test(phone) || phone.replace(/\D/g, '').length < 8)) {
    throw new AppError('Số điện thoại không hợp lệ.', 400)
  }
  return processLoan(pool, id, 'reserved', async (connection, loan) => {
    if (!loan.within_hold) throw new AppError('Phiếu đã hết thời gian giữ sách.', 409)
    const [[reader]] = await connection.execute('SELECT phone FROM users WHERE id = ?', [loan.user_id])
    const contactPhone = reader?.phone?.trim() || phone
    if (!contactPhone) throw new AppError('Vui lòng nhập số điện thoại của bạn đọc.', 400)
    const [copy] = await connection.execute(
      "UPDATE book_copies SET status = 'borrowed' WHERE id = ? AND status = 'reserved'", [loan.copy_id])
    if (!copy.affectedRows) throw new AppError('Bản sao không còn được giữ cho phiếu này.', 409)
    const [result] = await connection.execute(
      `UPDATE borrow_records SET status = 'borrowing', received_at = NOW(), due_date = DATE_ADD(CURRENT_DATE, INTERVAL 14 DAY),
       pickup_phone = ?, pickup_address = ?, processed_by = ? WHERE id = ? AND hold_until > NOW()`,
      [contactPhone, address, staffId, id])
    if (!result.affectedRows) throw new AppError('Phiếu đã hết thời gian giữ sách.', 409)
  })
}

export async function extendLoan(pool, id, staffId, dueDate) {
  if (typeof dueDate !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(dueDate) ||
      !Number.isFinite(Date.parse(dueDate)) || new Date(dueDate).toISOString().slice(0, 10) !== dueDate) {
    throw new AppError('Ngày trả mới không hợp lệ.', 400)
  }
  const [result] = await pool.execute(
    `UPDATE borrow_records SET due_date = ?, processed_by = ?
     WHERE id = ? AND status = 'borrowing' AND due_date < ? AND CURRENT_DATE < ?`,
    [dueDate, staffId, id, dueDate, dueDate])
  if (!result.affectedRows) {
    throw new AppError('Chỉ có thể gia hạn phiếu đang mượn đến ngày sau hôm nay và sau hạn trả hiện tại.', 409)
  }
  return { id, due_date: dueDate }
}

export function returnLoan(pool, id, staffId, copyStatus, note, staffNote = null) {
  return processLoan(pool, id, 'borrowing', async (connection, loan) => {
    const [copy] = await connection.execute(
      "UPDATE book_copies SET status = ?, condition_note = COALESCE(?, condition_note) WHERE id = ? AND status = 'borrowed'",
      [copyStatus, note, loan.copy_id]
    )
    if (!copy.affectedRows) throw new AppError('Trạng thái bản sao không khớp với phiếu mượn.', 409)
    // Returned and rejected/cancelled are mutually exclusive final states.
    // The existing per-loan reason column stores the public note for that outcome.
    await connection.execute(
      "UPDATE borrow_records SET status = 'returned', return_date = NOW(), processed_by = ?, reject_reason = ? WHERE id = ?",
      [staffId, staffNote, id]
    )
  })
}
