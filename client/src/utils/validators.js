const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[0-9+\-\s()]{8,20}$/

export function validateEmail(email) {
  if (!email || !email.trim()) return 'Vui lòng nhập email.'
  if (!EMAIL_REGEX.test(email.trim())) return 'Địa chỉ email không hợp lệ.'
  return ''
}

export function validateRequired(value, label) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return `Vui lòng nhập ${label}.`
  }
  return ''
}

export function validatePassword(password, label = 'mật khẩu') {
  if (!password) return `Vui lòng nhập ${label}.`
  if (password.length < 6) return `${label.charAt(0).toUpperCase() + label.slice(1)} cần ít nhất 6 ký tự.`
  if (new TextEncoder().encode(password).length > 72) return 'Mật khẩu không được vượt quá 72 byte.'
  return ''
}

export function validatePhone(phone) {
  if (!phone || !phone.trim()) return ''
  if (!PHONE_REGEX.test(phone.trim())) return 'Số điện thoại không hợp lệ (8–20 chữ số).'
  return ''
}

export function validateYear(year) {
  if (year === '' || year === null || year === undefined) return ''
  const num = Number(year)
  const currentYear = new Date().getFullYear()
  if (!Number.isInteger(num) || num < 1000 || num > currentYear + 1) {
    return `Năm xuất bản phải từ 1000 đến ${currentYear + 1}.`
  }
  return ''
}

export function validateUrl(url) {
  if (!url || !url.trim()) return ''
  if (/^\/covers\/[a-z0-9-]+\.(jpg|png|webp)$/.test(url.trim())) return ''
  try {
    const parsed = new URL(url.trim())
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return 'URL phải bắt đầu bằng http:// hoặc https://.'
    }
    return ''
  } catch {
    return 'Đường dẫn ảnh không hợp lệ.'
  }
}

export function hasErrors(errors) {
  return Object.values(errors).some(Boolean)
}
