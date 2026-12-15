import test from 'node:test'
import assert from 'node:assert/strict'
import { answerReader } from '../src/services/readingAssistant.js'
import { MAX_ACTIVE_LOANS } from '../src/config/loanPolicy.js'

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
