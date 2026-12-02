import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, WarningCircle } from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import {
  validateEmail,
  validatePassword,
  validatePhone,
  validateRequired,
  hasErrors,
} from '../utils/validators'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'

export default function RegisterPage() {
  const { register, loginWithGoogle } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {
      full_name: validateRequired(form.full_name, 'họ và tên'),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirm_password:
        form.confirm_password !== form.password ? 'Mật khẩu xác nhận không khớp.' : '',
    }
    setFieldErrors(errs)
    setFormError('')
    if (hasErrors(errs)) return

    setSubmitting(true)
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      toast.success('Đăng ký tài khoản bạn đọc thành công!')
      navigate('/', { replace: true })
    } catch (err) {
      setFormError(err.message || 'Không thể đăng ký tài khoản.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleCredential = async (credential) => {
    setFormError('')
    setSubmitting(true)
    try {
      const signedIn = await loginWithGoogle(credential)
      toast.success(`Đăng nhập Google thành công, chào ${signedIn.full_name}!`)
      navigate('/', { replace: true })
    } catch (err) {
      setFormError(err.message || 'Đăng nhập bằng Google không thành công.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="card card--padded">
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div className="page-header__eyebrow">Thành viên mới</div>
          <h1>Đăng ký tài khoản bạn đọc</h1>
          <p className="text-sm text-muted" style={{ marginTop: '0.35rem' }}>
            Tài khoản đăng ký mới luôn được cấp vai trò <strong>Bạn đọc (member)</strong> để gửi yêu cầu mượn sách và
            đánh giá sau khi đọc.
          </p>
        </div>

        {formError ? (
          <div className="alert alert--danger" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            <WarningCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField id="reg-name" label="Họ và tên" required error={fieldErrors.full_name}>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              className={`field__input ${fieldErrors.full_name ? 'field__input--error' : ''}`}
              placeholder="Nguyễn Văn A"
              value={form.full_name}
              onChange={(e) => handleChange('full_name', e.target.value)}
            />
          </FormField>

          <FormField id="reg-email" label="Email" required error={fieldErrors.email}>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              className={`field__input ${fieldErrors.email ? 'field__input--error' : ''}`}
              placeholder="nguyenvana@example.com"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
            />
          </FormField>

          <FormField id="reg-phone" label="Số điện thoại" error={fieldErrors.phone} hint="Tùy chọn, dùng để liên hệ khi có sách">
            <input
              id="reg-phone"
              type="tel"
              autoComplete="tel"
              className={`field__input ${fieldErrors.phone ? 'field__input--error' : ''}`}
              placeholder="0912 345 678"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
          </FormField>

          <FormField id="reg-password" label="Mật khẩu" required error={fieldErrors.password} hint="Ít nhất 6 ký tự">
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              className={`field__input ${fieldErrors.password ? 'field__input--error' : ''}`}
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
            />
          </FormField>

          <FormField
            id="reg-confirm"
            label="Xác nhận mật khẩu"
            required
            error={fieldErrors.confirm_password}
          >
            <input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              className={`field__input ${fieldErrors.confirm_password ? 'field__input--error' : ''}`}
              placeholder="Nhập lại mật khẩu"
              value={form.confirm_password}
              onChange={(e) => handleChange('confirm_password', e.target.value)}
            />
          </FormField>

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
            <UserPlus size={18} aria-hidden="true" />
            {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản bạn đọc'}
          </Button>
        </form>

        <div className="auth-divider">
          <span>Hoặc</span>
        </div>

        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={submitting} />

        <p className="text-sm text-muted" style={{ marginTop: 'var(--space-5)', textAlign: 'center' }}>
          Đã có tài khoản?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  )
}
