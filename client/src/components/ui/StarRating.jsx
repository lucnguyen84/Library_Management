import React from 'react'
import { Star } from '@phosphor-icons/react'

export function StarRatingDisplay({ value = 0, count, size = 16 }) {
  const rounded = Math.round(Number(value) || 0)
  return (
    <span className="stars" aria-label={`Điểm trung bình ${Number(value || 0).toFixed(1)} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          weight={star <= rounded ? 'fill' : 'regular'}
          aria-hidden="true"
        />
      ))}
      <span
        style={{
          marginLeft: '0.3rem',
          fontSize: '0.82rem',
          fontWeight: 600,
          color: 'var(--color-text)',
        }}
      >
        {Number(value || 0).toFixed(1)}
      </span>
      {typeof count === 'number' ? (
        <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
          ({count})
        </span>
      ) : null}
    </span>
  )
}

export function StarRatingInput({ value, onChange, disabled = false }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Chọn số sao đánh giá">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={star === value}
            aria-label={`${star} sao`}
            className="star-btn"
            disabled={disabled}
            onClick={() => onChange(star)}
          >
            <Star size={24} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
          </button>
        )
      })}
      <span className="text-sm text-muted" style={{ marginLeft: '0.4rem' }}>
        {value ? `${value}/5 sao` : 'Chưa chọn'}
      </span>
    </div>
  )
}
