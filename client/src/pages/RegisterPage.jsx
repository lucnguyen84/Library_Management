import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus, WarningCircle } from '@phosphor-icons/react'
import { authService } from '../services/authService'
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
  const { verifyRegistration, loginWithGoogle } = useAuth()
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

  const [challenge, setChallenge] = useState(null)
  const [digits, setDigits] = useState(() => Array(6).fill(''))
  const digitInputs = useRef([])
  const code = digits.join('')
  const [clock, setClock] = useState(Date.now)
  const [locked, setLocked] = useState(false)
  const seconds = challenge ? Math.max(0, Math.ceil((challenge.expiresAt - clock) / 1000)) : 0

  useEffect(() => {
    if (!challenge) return
    const timer = setInterval(() => setClock(Date.now()), 250)
    return () => clearInterval(timer)
  }, [challenge])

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
      const issued = await authService.register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      })
      setClock(Date.now())
      setDigits(Array(6).fill(''))
      setLocked(false)
      setChallenge(issued)
    } catch (err) {
      setFormError(err.message || 'Không thể đăng ký tài khoản.')
    } finally {
      setSubmitting(false)
    }
  }

  function enterDigits(index, text) {
    const numbers = text.replace(/\D/g, '').slice(0, 6)
    if (text && !numbers) return
    const start = numbers.length === 6 ? 0 : index
    const next = [...digits]
    next[start] = ''
    for (let i = 0; i < numbers.length && start + i < next.length; i++) {
      next[start + i] = numbers[i]
    }
    setDigits(next)
    digitInputs.current[Math.min(start + numbers.length, 5)]?.focus()
  }

  async function verify(event) {
    event.preventDefault()
    if (code.length !== 6 || !seconds || locked || submitting) return
    setFormError('')
    setSubmitting(true)
    try {
      await verifyRegistration({ challengeId: challenge.challengeId, code })
      toast.success('Đăng ký tài khoản thành công!')
      navigate('/', { replace: true })
    } catch (err) {
      setFormError(err.message)
      if (err.status === 429 || err.status === 410) setLocked(true)
    } finally {
      setSubmitting(false)
    }
  }

  async function cancel() {
    setSubmitting(true)
    try {
      await authService.cancelRegistration(challenge.challengeId)
    } catch {
      // Khi mất kết nối, yêu cầu chưa xác thực sẽ tự hết hạn trên máy chủ.
    }
    navigate('/login', { replace: true })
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

  if (challenge) return (
    <div className="auth-layout">
      <div className="card card--padded form-stack">
        <h1>Xác thực tài khoản</h1>
        <p>Nhập mã 6 số đã gửi đến <strong>{form.email.trim()}</strong>.</p>
        <form className="form-stack" onSubmit={verify}>
          <fieldset className="otp-field">
            <legend className="field__label">Mã xác thực</legend>
            <div className="otp-digits">
              {digits.map((digit, index) => (
                <input key={index} className="field__input otp-digit" type="text" inputMode="numeric"
                  ref={node => { digitInputs.current[index] = node }}
                  aria-label={`Chữ số thứ ${index + 1}`} value={digit}
                  autoComplete={index === 0 ? 'one-time-code' : 'off'} autoFocus={index === 0}
                  disabled={!seconds || locked || submitting}
                  onFocus={e => e.target.select()}
                  onClick={e => e.target.select()}
                  onChange={e => enterDigits(index, e.target.value)}
                  onPaste={e => {
                    e.preventDefault()
                    enterDigits(index, e.clipboardData.getData('text'))
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Backspace' && !digit && index > 0) {
                      e.preventDefault()
                      enterDigits(index - 1, '')
                    }
                  }} />
              ))}
            </div>
          </fieldset>
          {formError && <p className="alert alert--danger" role="alert">{formError}</p>}
          {seconds > 0 ? <>
            <p>Mã còn hiệu lực trong {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}.</p>
            <Button type="submit" disabled={submitting || locked || code.length !== 6}>Xác thực tài khoản</Button>
          </> : <>
            <p role="status">Mã đã hết hạn. Vui lòng gửi lại mã để tiếp tục.</p>
            <Button type="button" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Đang gửi…' : 'Gửi lại mã'}
            </Button>
          </>}
          <Button type="button" variant="secondary" onClick={cancel} disabled={submitting}>Thoát</Button>
        </form>
      </div>
    </div>
  )

  return (
    <div className="auth-layout">
      <div className="card card--padded">
        <div style={{ marginBottom: 'var(--space-5)' }}>
          <div className="page-header__eyebrow"></div>
          <h1 style={{ textAlign: 'center' }}>Đăng ký tài khoản</h1>
          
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

          <FormField id="reg-phone" label="Số điện thoại" error={fieldErrors.phone} >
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
            {submitting ? 'Đang gửi mã...' : 'Đăng ký'}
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
