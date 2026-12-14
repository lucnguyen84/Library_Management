import React, { useEffect, useRef, useState } from 'react'
import bookieMascot from '../assets/bookie-mascot.png'

function keepOnScreen(x, y, button) {
  const margin = 8
  return {
    left: Math.max(margin, Math.min(x, document.documentElement.clientWidth - button.offsetWidth - margin)),
    top: Math.max(margin, Math.min(y, document.documentElement.clientHeight - button.offsetHeight - margin)),
  }
}

export default function BookieLauncher({ greeting, onOpen }) {
  const button = useRef(null)
  const gesture = useRef(null)
  const suppressClick = useRef(false)
  const [position, setPosition] = useState(null)
  const [showGreeting, setShowGreeting] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowGreeting(false), 12000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const resize = () => setPosition(p => p && keepOnScreen(p.left, p.top, button.current))
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  function startDrag(e) {
    if (!e.isPrimary || e.button !== 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top }
    suppressClick.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function move(e) {
    const start = gesture.current
    if (!start || start.id !== e.pointerId) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (!suppressClick.current && Math.hypot(dx, dy) < 5) return
    suppressClick.current = true
    setShowGreeting(false)
    setPosition(keepOnScreen(start.left + dx, start.top + dy, e.currentTarget))
  }

  return <button ref={button} type="button" className="bookie-launcher"
    style={position ? { ...position, right: 'auto', bottom: 'auto' } : undefined}
    aria-label="Mở trò chuyện với Bookie" aria-haspopup="dialog"
    title="Nhấn để hỏi Bookie · Kéo để di chuyển"
    onPointerDown={startDrag} onPointerMove={move}
    onLostPointerCapture={() => { gesture.current = null }}
    onClick={e => {
      if (e.detail !== 0 && suppressClick.current) return
      setShowGreeting(false)
      onOpen()
    }}>
    {showGreeting && <span className="bookie-greeting">
      <strong>{greeting}</strong>
      Mình có thể giúp gì cho bạn?
    </span>}
    <img src={bookieMascot} alt="" className="bookie-launcher__mascot" draggable={false} />
    <span className="bookie-launcher__label">Bookie</span>
  </button>
}
