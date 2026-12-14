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
  const server = createApp({ jwtSecret: randomUUID() }).listen(0, '127.0.0.1')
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
  async function loginAs(role) {
    const email = prefix + userIds.length + '@example.invalid'
    const [user] = await pool.execute('INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [prefix, email, hash, role])
    userIds.push(user.insertId)
    const { data } = await request('POST', '/auth/login', '', { email, password }, 200)
    return data.token
  }

  const librarian = await loginAs('librarian')
  const readers = [await loginAs('member'), await loginAs('member')]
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
  const loans = await Promise.all(readers.map(async token => {
    const { data } = await request('POST', '/borrows', token, { book_id: bookId, pickup_date: date }, 201)
    return data.id
  }))
  const earliest = Math.min(...loans)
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
    'SELECT status, due_date, hold_until = DATE_ADD(pickup_date, INTERVAL 2 DAY) AS correct_hold FROM borrow_records WHERE id=?', [loans[winner]])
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
  await staff('PATCH', loanPath + '/return', { copy_status: 'damaged', condition_note: 'Repair cover' })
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
  await staff('PATCH', '/borrows/' + waitingId + '/approve', { copy_id: copyId })
  await pool.execute('UPDATE borrow_records SET hold_until = NOW() WHERE id = ?', [waitingId])
  await staff('PATCH', '/borrows/' + waitingId + '/pickup', contact, 409)
  await expireReservations(pool)
  const [[expired]] = await pool.execute('SELECT status FROM borrow_records WHERE id=?', [waitingId])
  assert.equal(expired.status, 'cancelled')
  assert.equal((await staff('GET', `/books/${bookId}/copies`)).items[0].status, 'available')
  const members = await staff('GET', '/users?search=' + prefix)
  assert.equal(members.items.length, 2)
  assert.ok(members.items.every(user => user.role === 'member'))
  assert.equal((await staff('GET', '/stats/overview')).accounts, null)
})
