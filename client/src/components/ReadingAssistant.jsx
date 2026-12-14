import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import BookieLauncher from './BookieLauncher'
import bookieMascot from '../assets/bookie-mascot.png'
import Modal from './ui/Modal'
import Button from './ui/Button'
import { apiRequest } from '../services/apiClient'
import { useAuth } from '../context/AuthContext'

export default function ReadingAssistant() {
  const { pathname } = useLocation()
  const { user } = useAuth()
  const workflowQuestion = {
    member: 'Vì sao tôi chưa mượn được sách?',
    librarian: 'Từ lúc duyệt phiếu đến khi nhận trả cần làm gì?',
    admin: 'Làm sao đổi quyền cho tài khoản?',
  }[user?.role] || 'Lần đầu mượn sách cần làm gì?'
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [turns, setTurns] = useState([])
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: 'nearest' })
  }, [open, turns, busy])

  async function ask(question, bookId) {
    const message = question.trim()
    if (!message || busy) return
    const previousIds = turns.filter(t => t.books?.length).at(-1)?.books.map(b => b.id) || []
    const history = turns.filter(t => !t.error).slice(-6).map(t => ({
      role: t.question ? 'user' : 'model', text: t.question || t.reply,
    }))
    setText('')
    setBusy(true)
    setTurns(prev => [...prev, { question: message }])
    try {
      const answer = await apiRequest('/reading-assistant', {
        method: 'POST', body: { message, bookId, previousIds, history, page: pathname },
      })
      setTurns(prev => [...prev, answer])
    } catch (err) {
      setTurns(prev => [...prev, { reply: err.message, error: true }])
      setText(message)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <BookieLauncher onOpen={() => setOpen(true)} />
    <Modal isOpen={open} onClose={() => setOpen(false)} title={
      <span className="bookie-modal-title">
        <img src={bookieMascot} alt="" className="bookie-modal-title__avatar" />
        <span>Bookie</span>
      </span>
    } footer={
      <form className="reader-chat-form" onSubmit={e => { e.preventDefault(); ask(text) }}>
        <label className="sr-only" htmlFor="reader-question">Câu hỏi cho Bookie</label>
        <input id="reader-question" className="field__input" placeholder="Hỏi về sách hoặc cách dùng thư viện…"
          maxLength={600} value={text} onChange={e => setText(e.target.value)} />
        <Button type="submit" disabled={busy || !text.trim()}>Gửi</Button>
      </form>
    }>
      <div className="form-stack" role="log" aria-live="polite">
        {!turns.length && <>
          <p>Bạn cần tìm sách hay đang vướng ở bước nào? Bookie có thể gợi ý sách, tóm tắt nội dung và hướng dẫn bạn dùng thư viện.</p>
          <div className="table-actions">{[workflowQuestion, 'Gợi ý sách về lập trình', 'Tóm tắt Clean Code'].map(q =>
            <Button key={q} variant="secondary" size="sm" onClick={() => ask(q)}>{q}</Button>)}</div>
        </>}
        {turns.map((turn, i) => turn.question
          ? <p className="reader-question" key={i}>{turn.question}</p>
          : <div key={i} className="form-stack">
            <p className="bookie-reply">{turn.reply}</p>
            {turn.links?.length > 0 && <div className="table-actions">
              {turn.links.map(link => <Link key={link.path} to={link.path} className="btn btn--secondary btn--sm"
                onClick={() => setOpen(false)}>{link.label}</Link>)}
            </div>}
            {turn.books?.map(book => <article key={book.id} className="reader-book">
              <Link to={`/books/${book.id}`} onClick={() => setOpen(false)}><strong>{book.title}</strong></Link>
              <p className="text-xs text-muted">{book.author} · {book.available > 0 ? `Còn ${book.available} bản` : 'Hết bản sẵn sàng'}</p>
              <p>{book.summary}</p>
              {turn.books.length > 1 && <Button size="sm" variant="secondary" disabled={busy}
                onClick={() => ask('Tóm tắt ' + book.title, book.id)}>Tóm tắt cuốn này</Button>}
            </article>)}
          </div>)}
        {busy && <p role="status">Bookie đang trả lời…</p>}
        <div ref={end} />
      </div>
    </Modal>
  </>
}
