import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SignIn, WarningCircle, Key } from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { USE_MOCK_API } from '../services/apiClient'
import { validateEmail, validateRequired, hasErrors } from '../utils/validators'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import GoogleSignInButton from '../components/auth/GoogleSignInButton'

const DEMO_ACCOUNTS = [
  {
    label: 'Bạn đọc (Nguyễn Minh Anh)',
    role: 'Bạn đọc',
    tone: 'neutral',
    email: 'member@library.local',
    pass: 'Member123!',
    note: 'Có sách đã trả (viết được đánh giá) + 1 phiếu chờ duyệt',
  },
  {
    label: 'Bạn đọc có sách quá hạn (Trần Hoàng Nam)',
    role: 'Bạn đọc',
    tone: 'danger',
    email: 'member2@library.local',
    pass: 'Member123!',
    note: 'Minh họa chặn mượn mới khi đang quá hạn',
  },
  {
    label: 'Thủ thư (Lê Thu Hà)',
    role: 'Thủ thư',
    tone: 'info',
    email: 'librarian@library.local',
    pass: 'Librarian123!',
    note: 'Quản lý kho, mã vạch, duyệt mượn trả, kiểm duyệt',
  },
  {
    label: 'Quản trị viên (Phạm Quốc Bảo)',
    role: 'Admin',
    tone: 'warning',
    email: 'admin@library.local',
    pass: 'Admin123!',
    note: 'Quản lý tài khoản, phân quyền, thống kê toàn hệ thống',
  },
]

export default function LoginPage() {
  const { login, loginWithGoogle } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const navigateByRole = (signedIn) => {
    if (redirectTo && redirectTo !== '/login' && redirectTo !== '/register') {
      navigate(redirectTo, { replace: true })
    } else if (signedIn.role === 'librarian') {
      navigate('/librarian/borrows', { replace: true })
    } else if (signedIn.role === 'admin') {
      navigate('/admin/users', { replace: true })
    } else {
      navigate('/', { replace: true })
    }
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

  const fillDemo = (acc) => {
    setEmail(acc.email)
    setPassword(acc.pass)
    setFieldErrors({})
    setFormError('')
  }

  return (
    <div className="auth-layout">
      <div className="card card--padded">
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div className="page-header__eyebrow">Tài khoản thư viện</div>
          <h1>Đăng nhập</h1>
          <p className="text-sm text-muted" style={{ marginTop: '0.35rem' }}>
            Sử dụng tài khoản bạn đọc, thủ thư hoặc quản trị viên để tiếp tục.
          </p>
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

          <FormField id="login-password" label="Mật khẩu" required error={fieldErrors.password}>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className={`field__input ${fieldErrors.password ? 'field__input--error' : ''}`}
              placeholder="Nhập mật khẩu của bạn"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>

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
          Chưa có tài khoản bạn đọc?{' '}
          <Link to="/register" style={{ fontWeight: 600 }}>
            Đăng ký ngay
          </Link>
        </p>

        {USE_MOCK_API ? (
          <div className="demo-accounts">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600, fontSize: '0.84rem' }}>
              <Key size={16} aria-hidden="true" />
              <span>Tài khoản mẫu (nhấn để điền nhanh theo vai trò)</span>
            </div>
            <div className="demo-accounts__list">
              {DEMO_ACCOUNTS.map((acc) => (
                <button key={acc.email} type="button" className="demo-account-btn" onClick={() => fillDemo(acc)}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{acc.label}</div>
                    <div className="text-xs text-muted">{acc.note}</div>
                  </div>
                  <Badge tone={acc.tone}>{acc.role}</Badge>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
