import React, { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import FormField from '../components/ui/FormField'
import { GuidedPasswordInput } from '../components/ui/PasswordInput'
import { validatePassword } from '../utils/validators'
import { apiRequest } from '../services/apiClient'
import { useToast } from '../context/ToastContext'

export default function ForgotPasswordPage() {
  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [digits, setDigits] = useState(Array(6).fill(''))
  const inputs = useRef([])
  const [expiresAt, setExpiresAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const seconds = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const code = digits.join('')
  useEffect(() => {
    if (step !== 'otp') return
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [step])

  function enter(index, value) {
    const numbers = value.replace(/\D/g, '').slice(0, 6 - index)
    if (value && !numbers) return
    const next = [...digits]
    next.splice(index, numbers.length || 1, ...(numbers || ['']))
    setDigits(next)
    inputs.current[Math.min(index + numbers.length, 5)]?.focus()
  }
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [challenge, setChallenge] = useState('')
  const [token, setToken] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const navigate = useNavigate()
  const post = (action, body) => apiRequest('/auth/password-reset/' + action, { method: 'POST', body })

  async function submit(action) {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      if (action === 'email') {
        const result = await post('request', { email })
        setChallenge(result.challengeId)
        setDigits(Array(6).fill(''))
        setExpiresAt(result.expiresAt)
        setNow(Date.now())
        setStep('otp')
        toast.success('Đã gửi mã xác thực đến email của bạn.')
      } else if (action === 'otp') {
        const result = await post('verify', { challengeId: challenge, code })
        setToken(result.token)
        setStep('password')
      } else {
        const passwordError = validatePassword(password)
        if (passwordError) throw new Error(passwordError)
        if (password !== confirm) throw new Error('Mật khẩu xác nhận chưa khớp.')
        await post('complete', { token, password })
        toast.success('Đã đổi mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.')
        navigate('/login', { replace: true })
      }
    } catch (err) {
      setError(err.message)
      if (action === 'password' && [409, 410].includes(err.status)) {
        setPassword('')
        setConfirm('')
        setStep('email')
      }
    } finally { setBusy(false) }
  }

  return <div className="auth-layout"><div className="card card--padded account-form-card account-recovery">
    <header className="account-form-heading">
      <div className="page-header__eyebrow">Bước {{email: 1, otp: 2, password: 3}[step]} / 3</div>
      <h1>{{email: 'Quên mật khẩu', otp: 'Xác nhận mã', password: 'Đặt mật khẩu mới'}[step]}</h1>
    </header>
    <form className="form-stack" onSubmit={e => { e.preventDefault(); submit(step) }}>
      {step === 'email' && <label>Email đã đăng ký
        <input className="field__input" type="email" autoComplete="email" placeholder="ban.doc@example.com" required value={email} onChange={e => setEmail(e.target.value)} />
      </label>}
      {step === 'otp' && <>
        <p>Nhập mã 6 số đã gửi đến <strong>{email}</strong>.</p>
        <fieldset key={challenge} className="otp-field" disabled={!seconds}>
          <legend className="field__label">Mã xác thực</legend>
          <div className="otp-digits">{digits.map((digit, i) => (
            <input key={i} className="field__input otp-digit" inputMode="numeric" value={digit}
              aria-label={`Chữ số thứ ${i + 1}`} autoComplete={i === 0 ? 'one-time-code' : 'off'}
              autoFocus={i === 0} ref={node => { inputs.current[i] = node }}
              onFocus={e => e.target.select()} onChange={e => enter(i, e.target.value)}
              onPaste={e => { e.preventDefault(); enter(i, e.clipboardData.getData('text')) }}
              onKeyDown={e => {
                if (e.key === 'Backspace' && !digit && i > 0) { e.preventDefault(); enter(i - 1, '') }
              }} />
          ))}</div>
        </fieldset>
        <p style={{ textAlign: 'center' }}>{seconds > 0
          ? <>Mã còn hiệu lực trong <strong role="timer">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</strong></>
          : <span role="status">Mã đã hết hạn. Hãy gửi lại mã để tiếp tục.</span>}</p>
      </>}
      {step === 'password' && <>
        <FormField id="reset-password" label="Mật khẩu mới" required>
          <GuidedPasswordInput id="reset-password" autoComplete="new-password" minLength={6}
            required value={password} onChange={e => { setError(''); setPassword(e.target.value) }} />
        </FormField>
        <FormField id="reset-confirm" label="Xác nhận mật khẩu mới" required>
          <GuidedPasswordInput id="reset-confirm" autoComplete="new-password" confirmWith={password}
            required value={confirm} onChange={e => { setError(''); setConfirm(e.target.value) }} />
        </FormField>
      </>}
      {error && <p className="alert alert--danger" role="alert">{error}</p>}
      <Button type="submit" size="lg" fullWidth disabled={busy || (step === 'otp' && (!seconds || code.length !== 6))}>{busy ? 'Đang xử lý…' : {email:'Gửi mã xác thực', otp:'Xác nhận mã', password:'Đổi mật khẩu'}[step]}</Button>
      {step === 'otp' && <Button type="button" variant="secondary" disabled={busy || seconds > 0} onClick={() => submit('email')}>Gửi lại mã</Button>}
    </form>
    <div className="account-return"><Link to="/login">Quay lại đăng nhập</Link></div>
  </div></div>
}
