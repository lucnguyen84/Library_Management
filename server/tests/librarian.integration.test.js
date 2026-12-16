import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { expireReservations } from '../src/services/librarianLoans.js'
import { pool } from '../src/config/db.js'

// Opt in with LIBRARY_MYSQL_TESTS=1 on a local DB initialized from schema.sql.
test('librarian inventory, competing checkouts, return and review moderation', {
  skip: process.env.LIBRARY_MYSQL_TESTS !== '1',
}, async t => {
  const prefix = 'qa-' + randomUUID()
  const password = randomUUID()
  const hash = await bcrypt.hash(password, 4)
  let resetCode
  const server = createApp({
    jwtSecret: randomUUID(),
    sendEmail: async (_, code) => { resetCode = code },
  }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  const root = 'http://127.0.0.1:' + server.address().port + '/api'
  const userIds = []
  let bookId, authorId, categoryId
  t.after(async () => {
    try {
      if (bookId) {
        for (const table of ['reviews', 'borrow_records', 'book_copies']) {
          await pool.execute(`DELETE FROM ${table} WHERE book_id = ?`, [bookId])
        }
        await pool.execute('DELETE FROM books WHERE id = ?', [bookId])
      }
      if (authorId) await pool.execute('DELETE FROM authors WHERE id = ?', [authorId])
      if (categoryId) await pool.execute('DELETE FROM categories WHERE id = ?', [categoryId])
      for (const id of userIds) await pool.execute('DELETE FROM users WHERE id = ?', [id])
    } finally {
      await new Promise(resolve => server.close(resolve))
      await pool.end()
    }
  })

  async function request(method, path, token, body, expected) {
    const response = await fetch(root + path, {
      method, body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    })
    const data = await response.json()
    if (expected !== undefined) assert.equal(response.status, expected, method + ' ' + path + ' ' + JSON.stringify(data))
    return { data, status: response.status }
  }
  async function loginAs(role, phone = null) {
    const email = prefix + userIds.length + '@example.invalid'
    const [user] = await pool.execute('INSERT INTO users (full_name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)',
      [prefix, email, hash, role, phone])
    userIds.push(user.insertId)
    const { data } = await request('POST', '/auth/login', '', { email, password }, 200)
    return data.token
  }

  const librarianPhone = '0987654321'
  const librarian = await loginAs('librarian', librarianPhone)
  const readers = [await loginAs('member'), await loginAs('member')]
  const admin = await loginAs('admin')
  const staff = async (method, path, body, status = 200) => (await request(method, path, librarian, body, status)).data
  await request('POST', '/authors', readers[0], { name: prefix }, 403)
  authorId = (await staff('POST', '/authors', { name: prefix }, 201)).id
  categoryId = (await staff('POST', '/categories', { name: prefix }, 201)).id
  const book = { title: prefix, author_id: authorId, category_id: categoryId }
  bookId = (await staff('POST', '/books', book, 201)).id
  const copyId = (await staff('POST', `/books/${bookId}/copies`, { barcode: prefix }, 201)).id
  await staff('POST', `/books/${bookId}/copies`, { barcode: prefix }, 409)
  await staff('DELETE', '/books/' + bookId, undefined, 409)
  const date = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  await t.test('only the owner can cancel a pending request and it frees the quota', async () => {
    const body = { book_id: bookId, pickup_date: date }
    const { data } = await request('POST', '/borrows', readers[0], body, 201)
    await request('POST', '/borrows', readers[0], body, 409)
    const path = '/borrows/' + data.id + '/cancel'
    await request('PATCH', path, readers[1], undefined, 409)
    await request('PATCH', path, readers[0], undefined, 200)
    const mine = await request('GET', '/borrows/me?status=cancelled', readers[0], undefined, 200)
    assert.equal(mine.data.summary.activeCount, 0)
    assert.equal(mine.data.items[0].id, data.id)
    await request('POST', '/books/' + bookId + '/reviews', readers[0], { rating: 5, comment: 'Too early' }, 403)
  })
  await t.test('six concurrent requests by one reader never exceed five open loans', async t => {
    const ids = []
    t.after(async () => {
      for (const id of ids) {
        await pool.execute('DELETE FROM borrow_records WHERE book_id = ?', [id])
        await pool.execute('DELETE FROM book_copies WHERE book_id = ?', [id])
        await pool.execute('DELETE FROM books WHERE id = ?', [id])
      }
    })
    for (let i = 0; i < 6; i++) {
      const title = prefix + '-' + i
      const { id } = await staff('POST', '/books', { ...book, title }, 201)
      ids.push(id)
      await staff('POST', '/books/' + id + '/copies', { barcode: title }, 201)
    }
    const results = await Promise.all(ids.map(book_id =>
      request('POST', '/borrows', readers[0], { book_id, pickup_date: date })))
    assert.deepEqual(results.map(r => r.status).sort(), [201, 201, 201, 201, 201, 409])
    const mine = await request('GET', '/borrows/me?status=pending', readers[0], undefined, 200)
    assert.equal(mine.data.summary.activeCount, 5)
    assert.equal(mine.data.items.length, 5)
  })
  const loans = await Promise.all(readers.map(async token => {
    const { data } = await request('POST', '/borrows', token, { book_id: bookId, pickup_date: date }, 201)
    return data.id
  }))
  const earliest = Math.min(...loans)
  await t.test('filtered queues keep request order and admin is read only', async () => {
    const path = '/borrows?status=pending&search=' + prefix.toUpperCase()
    const queue = await staff('GET', path)
    assert.deepEqual(queue.items.map(r => r.id), [...loans].sort((a, b) => a - b))
    await request('GET', path, readers[0], undefined, 403)
    await request('GET', path, admin, undefined, 200)
    await request('PATCH', '/borrows/' + earliest + '/approve', admin, { copy_id: copyId }, 403)
  })
  await staff('PATCH', `/borrows/${Math.max(...loans)}/approve`, { copy_id: copyId }, 409)
  const approvals = await Promise.all(loans.map(id => request('PATCH', `/borrows/${id}/approve`, librarian,
    { copy_id: copyId })))
  assert.deepEqual(approvals.map(r => r.status).sort(), [200, 409])
  const winner = approvals.findIndex(r => r.status === 200)
  assert.equal(loans[winner], earliest)
  await staff('PATCH', '/copies/' + copyId, { status: 'available' }, 409)
  await staff('PATCH', `/borrows/${loans[1 - winner]}/reject`, { reject_reason: 'No available copy' })
  const loanPath = '/borrows/' + loans[winner]
  const [[reservation]] = await pool.execute(
    'SELECT status, due_date, hold_until = DATE_ADD(pickup_date, INTERVAL 1 DAY) AS correct_hold FROM borrow_records WHERE id=?', [loans[winner]])
  assert.equal(reservation.status, 'reserved')
  assert.equal(reservation.due_date, null)
  assert.equal(reservation.correct_hold, 1)
  await staff('PATCH', loanPath + '/return', { copy_status: 'available' }, 409)
  await staff('PATCH', loanPath + '/pickup', { phone: '123', address: '' }, 400)
  const contact = { phone: '0912345678', address: 'Test address' }
  await staff('PATCH', loanPath + '/pickup', { address: contact.address }, 400)
  await staff('PATCH', loanPath + '/pickup', contact)
  await staff('PATCH', loanPath + '/pickup', contact, 409)
  const [[receipt]] = await pool.execute(
    'SELECT pickup_phone,pickup_address,DATEDIFF(due_date,received_at) AS days FROM borrow_records WHERE id=?', [loans[winner]])
  assert.equal(receipt.days, 14)
  assert.equal(receipt.pickup_phone, contact.phone)
  assert.equal(receipt.pickup_address, contact.address)
  const [[dates]] = await pool.execute(
    `SELECT DATE_FORMAT(due_date, '%Y-%m-%d') AS original,
            DATE_FORMAT(due_date + INTERVAL 7 DAY, '%Y-%m-%d') AS extended
     FROM borrow_records WHERE id = ?`, [loans[winner]])
  const extension = { due_date: dates.extended }
  for (const token of [admin, readers[winner]]) {
    await request('PATCH', loanPath + '/extend', token, extension, 403)
  }
  await staff('PATCH', loanPath + '/extend', { due_date: '2030-02-30' }, 400)
  await staff('PATCH', loanPath + '/extend', { due_date: dates.original }, 409)
  await staff('PATCH', loanPath + '/extend', extension)
  const updated = await request('GET', '/borrows/me', readers[winner], undefined, 200)
  assert.equal(updated.data.items.find(item => item.id === loans[winner]).due_date, dates.extended)
  await staff('PATCH', loanPath + '/extend', { due_date: dates.original }, 409)
  await staff('PATCH', loanPath + '/return', { copy_status: 'damaged', condition_note: 'Repair cover', staff_note: 'Thank you' })
  const returned = await request('GET', '/borrows/me?status=returned', readers[winner], undefined, 200)
  const detail = returned.data.items.find(row => row.id === loans[winner])
  assert.equal(detail.processed_by_name, prefix)
  assert.equal(detail.processed_by_phone, librarianPhone)
  assert.equal(detail.pickup_phone, contact.phone)
  assert.equal(detail.staff_note, 'Thank you')
  assert.equal(detail.reject_reason, null)
  assert.ok(detail.return_date)
  const other = await request('GET', '/borrows/me', readers[1 - winner], undefined, 200)
  assert.ok(!other.data.items.some(row => row.id === detail.id))
  await staff('PATCH', loanPath + '/extend', { due_date: '2099-01-01' }, 409)
  assert.equal((await staff('GET', `/books/${bookId}/copies`)).items[0].status, 'damaged')
  const review = await request('POST', `/books/${bookId}/reviews`, readers[winner], { rating: 5, comment: 'Great book' }, 201)
  for (const status of ['hidden', 'visible']) {
    await staff('PATCH', `/reviews/${review.data.id}/moderate`, { status, moderation_reason: 'Checked review' })
    const { item } = await staff('GET', '/books/' + bookId)
    assert.equal(item.review_count, status === 'visible' ? 1 : 0)
  }
  await staff('PATCH', '/copies/' + copyId, { status: 'available' })
  const waiting = await request('POST', '/borrows', readers[winner], { book_id: bookId, pickup_date: date }, 201)
  const waitingId = waiting.data.id
  await pool.execute('UPDATE borrow_records SET pickup_date = CURRENT_DATE WHERE id = ?', [waitingId])
  await staff('PATCH', '/borrows/' + waitingId + '/approve', { copy_id: copyId })
  const [[sameDay]] = await pool.execute(
    'SELECT TIMESTAMPDIFF(SECOND, approved_date, hold_until) AS seconds_held FROM borrow_records WHERE id = ?', [waitingId])
  assert.equal(sameDay.seconds_held, 86400)
  await pool.execute('UPDATE borrow_records SET hold_until = NOW() WHERE id = ?', [waitingId])
  await staff('PATCH', '/borrows/' + waitingId + '/pickup', contact, 409)
  await expireReservations(pool)
  const [[expired]] = await pool.execute('SELECT status FROM borrow_records WHERE id=?', [waitingId])
  assert.equal(expired.status, 'cancelled')
  assert.equal((await staff('GET', `/books/${bookId}/copies`)).items[0].status, 'available')
  const members = await staff('GET', '/users?search=' + prefix)
  assert.equal(members.items.length, 2)
  assert.ok(members.items.every(user => user.role === 'member'))
  await t.test('statistics respect permissions and count copies separately from loans', async () => {
    const path = '/stats/overview'
    const stats = await staff('GET', path)
    assert.equal(stats.accounts, null)
    const category = stats.operations.categoryDistribution.find(c => c.id === categoryId)
    assert.equal(category.copyCount, 1)
    assert.equal(category.borrowCount, 1)
    const { data } = await request('GET', path, admin, undefined, 200)
    assert.ok(data.accounts.totalUsers >= 4)
    assert.equal(data.operations.overdueCount, stats.operations.overdueRecords.length)
    assert.deepEqual(data.operations.overdueRecords, [])
    await request('GET', path, readers[0], undefined, 403)
    await staff('GET', path + '?start=2025-02-30', undefined, 400)
  })
  await t.test('review editing, moderation filters, ownership and deletion', async () => {
    const path = '/reviews/' + review.data.id
    await request('PUT', path, readers[winner], { rating: 4, comment: prefix }, 200)
    const matches = await staff('GET', '/reviews?status=visible&search=' + prefix)
    assert.equal(matches.items[0].rating, 4)
    await request('DELETE', path, readers[1 - winner], undefined, 404)
    await request('DELETE', path, readers[winner], undefined, 200)
  })
  await t.test('profile, password change and single-use password recovery', async () => {
    const token = readers[0]
    const email = prefix + '1@example.invalid'
    const profile = await request('PATCH', '/auth/profile', token, { full_name: 'Test Reader', phone: '0912345678' }, 200)
    assert.equal(profile.data.user.phone, '0912345678')
    const changed = randomUUID()
    await request('PATCH', '/auth/password', token, { current_password: password, new_password: changed }, 200)
    await request('POST', '/auth/login', '', { email, password: changed }, 200)
    const reset = '/auth/password-reset/'
    const issued = await request('POST', reset + 'request', '', { email }, 200)
    const verified = await request('POST', reset + 'verify', '', {
      challengeId: issued.data.challengeId, code: resetCode,
    }, 200)
    const payload = { token: verified.data.token, password: randomUUID() }
    await request('POST', reset + 'complete', '', payload, 200)
    await request('POST', reset + 'complete', '', payload, 410)
    await request('POST', '/auth/login', '', { email, password: payload.password }, 200)
  })
})
