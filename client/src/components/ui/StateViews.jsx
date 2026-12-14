import React from 'react'
import { Books, WarningCircle, ArrowClockwise } from '@phosphor-icons/react'
import Button from './Button'

export function BookGridSkeleton({ count = 6 }) {
  return (
    <div className="books-grid" role="status" aria-busy="true" aria-label="Đang tải danh sách sách">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="card card--padded" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="skeleton" style={{ aspectRatio: '3 / 4', width: '100%' }} />
          <div className="skeleton" style={{ height: '14px', width: '40%' }} />
          <div className="skeleton" style={{ height: '20px', width: '85%' }} />
          <div className="skeleton" style={{ height: '14px', width: '60%' }} />
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="card card--padded" role="status" aria-busy="true" aria-label="Đang tải dữ liệu">
      <div className="form-stack">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="skeleton" style={{ height: '42px', width: '100%' }} />
        ))}
      </div>
    </div>
  )
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="state-box" role="status">
      <div className="state-box__icon" aria-hidden="true">
        {icon || <Books size={24} />}
      </div>
      <h3>{title}</h3>
      {description ? <p className="state-box__desc">{description}</p> : null}
      {action ? <div style={{ marginTop: '0.25rem' }}>{action}</div> : null}
    </div>
  )
}

export function ErrorState({ title = 'Không thể tải dữ liệu', message, onRetry }) {
  return (
    <div className="state-box state-box--error" role="alert">
      <div className="state-box__icon" aria-hidden="true">
        <WarningCircle size={24} />
      </div>
      <h3>{title}</h3>
      {message ? <p className="state-box__desc">{message}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry}>
          <ArrowClockwise size={16} aria-hidden="true" />
          Thử lại
        </Button>
      ) : null}
    </div>
  )
}
