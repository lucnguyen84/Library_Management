import React from 'react'
import { CheckCircle, WarningCircle, Info, X } from '@phosphor-icons/react'

const ICONS = {
  success: <CheckCircle size={20} weight="fill" color="var(--color-success)" />,
  error: <WarningCircle size={20} weight="fill" color="var(--color-danger)" />,
  info: <Info size={20} weight="fill" color="var(--color-info)" />,
}

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.type || 'info'}`} role="status">
          <span aria-hidden="true" style={{ flexShrink: 0, marginTop: '1px' }}>
            {ICONS[toast.type] || ICONS.info}
          </span>
          <div className="toast__body">
            {toast.title ? <div className="toast__title">{toast.title}</div> : null}
            <div className="toast__msg">{toast.message}</div>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-label="Đóng thông báo"
            onClick={() => onDismiss(toast.id)}
            style={{ padding: '0.2rem', minHeight: '24px' }}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
