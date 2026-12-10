import React, { useState } from 'react'
import { Eye, EyeSlash } from '@phosphor-icons/react'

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
