const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[0-9+\-\s()]{8,20}$/

/**
 * Validates and normalizes registration input against database schema constraints.
 */
export function validateProfileInput(payload) {
  const data = payload && typeof payload === 'object' ? payload : {}
  const errors = {}

  const full_name = typeof data.full_name === 'string' ? data.full_name.trim() : ''
  if (!full_name) {
    errors.full_name = 'Vui lòng nhập họ và tên.'
  } else if (full_name.length > 100) {
    errors.full_name = 'Họ và tên không được vượt quá 100 ký tự.'
  }

  let phone = null
  if (data.phone !== undefined && data.phone !== null) {
    if (typeof data.phone !== 'string') {
      errors.phone = 'Số điện thoại không hợp lệ.'
    } else {
      const trimmedPhone = data.phone.trim()
      if (trimmedPhone.length > 0) {
        if (trimmedPhone.length > 20 || !PHONE_REGEX.test(trimmedPhone)) {
          errors.phone = 'Số điện thoại không hợp lệ (8–20 chữ số).'
        } else {
          phone = trimmedPhone
        }
      }
    }
  }

  return { value: { full_name, phone }, errors: Object.keys(errors).length ? errors : null }
}

export function validateRegisterInput(payload) {
  const profile = validateProfileInput(payload)
  const errors = { ...profile.errors }
  const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : ''
  const password = typeof payload?.password === 'string' ? payload.password : ''
  if (!email) errors.email = 'Vui lòng nhập email.'
  else if (email.length > 100) errors.email = 'Email không được vượt quá 100 ký tự.'
  else if (!EMAIL_REGEX.test(email)) errors.email = 'Địa chỉ email không hợp lệ.'
  if (!password) errors.password = 'Vui lòng nhập mật khẩu.'
  else if (password.length < 6) errors.password = 'Mật khẩu cần ít nhất 6 ký tự.'
  else if (Buffer.byteLength(password) > 72) errors.password = 'Mật khẩu không được vượt quá 72 byte.'
  return {
    value: { ...profile.value, email, password },
    errors: Object.keys(errors).length > 0 ? errors : null,
  }
}

/**
 * Validates and normalizes login credentials.
 */
export function validateLoginInput(payload) {
  const data = payload && typeof payload === 'object' ? payload : {}
  const errors = {}

  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
  if (!email) {
    errors.email = 'Vui lòng nhập email.'
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Địa chỉ email không hợp lệ.'
  }

  const password = typeof data.password === 'string' ? data.password : ''
  if (!password) {
    errors.password = 'Vui lòng nhập mật khẩu.'
  }

  return {
    value: { email, password },
    errors: Object.keys(errors).length > 0 ? errors : null,
  }
}
