import test from 'node:test'
import assert from 'node:assert/strict'
import { answerReader } from '../src/services/readingAssistant.js'
import { MAX_ACTIVE_LOANS } from '../src/config/loanPolicy.js'

test('Bookie switches models once on overload and respects quota and credential errors', async t => {
  for (const [key, value] of Object.entries({ GEMINI_MODEL: 'gemini-3.5-flash-lite', GEMINI_API_KEY: 'test' })) {
    const old = process.env[key]
    process.env[key] = value
    t.after(() => {
      if (old === undefined) delete process.env[key]
      else process.env[key] = old
    })
  }
  const ask = () => answerReader({ message: 'Gợi ý sách' }, { listBooks: async () => [] })
  const statuses = [503, 200, 429, 403, 503, 503]
  const calls = t.mock.method(globalThis, 'fetch', async () => {
    const text = JSON.stringify({ reply: 'OK', ids: [], paths: [] })
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] }, { status: statuses.shift() })
  })
  assert.equal((await ask()).reply, 'OK')
  assert.match(calls.mock.calls[1].arguments[0], /gemini-3\.1-flash-lite:/)
  for (const statusCode of [429, 502, 503]) await assert.rejects(ask(), { statusCode })
  assert.equal(calls.mock.callCount(), 6)
  process.env.GEMINI_MODEL = 'gemini-3.1-flash-lite'
  calls.mock.mockImplementation(async () => { throw new DOMException('timeout', 'TimeoutError') })
  const catalog = { listBooks: async () => [{ id: 9, title: 'Clean Code', description: 'Lập trình' },
    { id: 10, title: 'Sử Việt' }] }
  const result = await answerReader({ message: 'Tóm tắt Clean Code' }, catalog)
  assert.match(calls.mock.calls[7].arguments[0], /gemini-3\.5-flash-lite:/)
  assert.deepEqual(result.books.map(b => b.id), [9])
  assert.equal(result.books[0].summary, 'Lập trình')
  const guide = await answerReader({ message: 'Tra cứu ISBN' }, catalog)
  assert.match(guide.reply, /Danh mục sách/)
  assert.equal(calls.mock.callCount(), 10)
})

test('Bookie answers the loan limit locally and only offers the member link to readers', async () => {
  const input = { message: 'Mượn tối đa bao nhiêu cuốn sách?' }
  for (const role of ['guest', 'admin', 'librarian', 'member']) {
    const answer = await answerReader(input, {}, role)
    assert.ok(answer.reply.includes(String(MAX_ACTIVE_LOANS)))
    assert.deepEqual(answer.links.map(link => link.path), role === 'member' ? ['/my-borrows'] : [])
  }
})

test('Bookie reads only the selected title and discards unrelated Gemini results and links', async t => {
  const key = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'test-only'
  t.after(() => {
    if (key === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = key
  })
  const catalog = {
    findBookById: async id => id === 7 ? { id, title: 'Test', description: 'Summary' } : null,
  }
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => {
    const text = JSON.stringify({ reply: 'Summary', ids: [7, 8, 7], paths: ['/admin/users', '/my-borrows'] })
    return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
  })
  const input = { message: 'Tóm tắt cuốn này', bookId: 7, page: '/books/7' }
  const answer = await answerReader(input, catalog, 'member')
  assert.deepEqual(answer.books.map(b => b.id), [7])
  assert.deepEqual(answer.links.map(link => link.path), ['/my-borrows'])
  await assert.rejects(answerReader({ ...input, bookId: 8 }, catalog), /không còn/)
  assert.equal(fetchMock.mock.callCount(), 1)
})
