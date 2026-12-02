import React from 'react'

export default function Badge({ tone = 'neutral', icon, children, className = '' }) {
  return (
    <span className={`badge badge--${tone} ${className}`.trim()}>
      {icon ? <span aria-hidden="true" style={{ display: 'inline-flex' }}>{icon}</span> : null}
      {children}
    </span>
  )
}
