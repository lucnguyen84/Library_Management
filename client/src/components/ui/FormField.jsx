import React from 'react'

export default function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  children,
}) {
  return (
    <div className="field">
      {label ? (
        <label htmlFor={id} className="field__label">
          {label}
          {required ? <span className="field__required" aria-hidden="true">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <span id={`${id}-error`} className="field__error" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="field__hint">
          {hint}
        </span>
      ) : null}
    </div>
  )
}
