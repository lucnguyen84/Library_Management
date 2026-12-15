import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SignIn, WarningCircle } from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { validateEmail, validateRequired, hasErrors } from '../utils/validators'
import FormField from '../components/ui/FormField'
import PasswordInput from '../components/ui/PasswordInput'
import Button from '../components/ui/Button'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const navigateByRole = (signedIn) => {
    if (signedIn.role === 'librarian') {
      const previous = location.state?.from
      const allowed = previous === '/profile' || previous === '/statistics' ||
        previous?.startsWith('/librarian/') || previous?.startsWith('/books/')
      navigate(allowed ? previous : '/librarian/borrows', { replace: true })
      return
    }
    if (signedIn.role === 'admin') {
      const previous = location.state?.from
      const allowed = ['/profile', '/statistics', '/librarian/borrows', '/admin/users'].includes(previous) ||
        previous?.startsWith('/books/')
      navigate(allowed ? previous : '/admin/users', { replace: true })
      return
    }
    navigate('/', { replace: true })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = {
      email: validateEmail(email),
      password: validateRequired(password, 'mật khẩu'),
    }
    setFieldErrors(errs)
    setFormError('')
    if (hasErrors(errs)) return

    setSubmitting(true)
    try {
      const signedIn = await login({ email: email.trim(), password })
      toast.success(`Chào mừng quay lại, ${signedIn.full_name}!`)
      navigateByRole(signedIn)
    } catch (err) {
      setFormError(err.message || 'Đăng nhập không thành công.')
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
      navigateByRole(signedIn)
    } catch (err) {
      setFormError(err.message || 'Đăng nhập bằng Google không thành công.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <div className="card card--padded account-form-card">
        <div className="account-form-heading">
          <div className="page-header__eyebrow">Tài khoản thư viện</div>
          <h1>Đăng nhập</h1>
          
        </div>

        {formError ? (
          <div className="alert alert--danger" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
            <WarningCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <FormField id="login-email" label="Email" required error={fieldErrors.email}>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className={`field__input ${fieldErrors.email ? 'field__input--error' : ''}`}
              placeholder="ban.doc@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <div className="field">
            <div className="account-field-heading">
              <label className="field__label" htmlFor="login-password">Mật khẩu <span className="field__required">*</span></label>
              <Link to="/forgot-password" reloadDocument>Quên mật khẩu?</Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              hasError={Boolean(fieldErrors.password)}
              placeholder="Nhập mật khẩu của bạn"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && <span className="field__error" role="alert">{fieldErrors.password}</span>}
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
            <SignIn size={18} aria-hidden="true" />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>

        <div className="auth-divider">
          <span>Hoặc</span>
        </div>

        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={submitting} />

        <p className="text-sm text-muted" style={{ marginTop: 'var(--space-5)', textAlign: 'center' }}>
          Chưa có tài khoản?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>
            Đăng ký ngay
          </Link>
        </p>

      </div>
    </div>
  )
}
