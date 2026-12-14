import React, { useState } from 'react'
import { Eye, EyeSlash } from '@phosphor-icons/react'
import { validatePassword } from '../../utils/validators'

function passwordHint(value, autoComplete, confirmWith) {
  if (autoComplete === 'current-password') return ['Nhập mật khẩu đang dùng để đăng nhập.']
  if (confirmWith !== undefined) {
    if (!value) return ['Nhập lại mật khẩu mới để xác nhận.']
    return value === confirmWith
      ? ['Mật khẩu đã khớp.', 'success']
      : ['Mật khẩu chưa khớp.', 'danger']
  }
  if (!value) return ['Mật khẩu mới cần ít nhất 6 ký tự.']
  const error = validatePassword(value)
  if (error) return [error, 'danger']
  return ['Mật khẩu đã đủ độ dài.', 'success']
}

export function GuidedPasswordInput({ confirmWith, ...props }) {
  const [focused, setFocused] = useState(false)
  const show = focused && !props.hasError
  const [message, tone] = show ? passwordHint(props.value, props.autoComplete, confirmWith) : []
  const hintId = props.id + '-hint'
  return <>
    <PasswordInput {...props}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      aria-describedby={props.hasError ? props.id + '-error' : show ? hintId : undefined}
    />
    {!props.hasError && <span id={hintId} role="status" className="field__hint password-hint"
      style={tone ? { color: 'var(--color-' + tone + ')' } : undefined}>
      {message}
    </span>}
  </>
}

/**
 * Password input with an accessible eye button to toggle visibility.
 */
export default function PasswordInput({ hasError = false, className = '', ...props }) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-field">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`field__input password-field__input ${hasError ? 'field__input--error' : ''} ${className}`.trim()}
      />
      <button
        type="button"
        className="password-field__toggle"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        aria-pressed={visible}
      >
        {visible ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  )
}
