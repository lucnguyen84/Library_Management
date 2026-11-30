import React, { createContext, useCallback, useContext, useState } from 'react'
import ToastContainer from '../components/ui/ToastContainer'

const ToastContext = createContext(null)

let nextToastId = 1

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback(
    ({ type = 'info', title, message, duration = 4200 }) => {
      const id = nextToastId++
      setToasts((prev) => [...prev, { id, type, title, message }])
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }, duration)
      }
      return id
    },
    []
  )

  const toast = {
    success: (message, title = 'Thành công') => showToast({ type: 'success', title, message }),
    error: (message, title = 'Có lỗi xảy ra') => showToast({ type: 'error', title, message, duration: 5500 }),
    info: (message, title = 'Thông báo') => showToast({ type: 'info', title, message }),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
