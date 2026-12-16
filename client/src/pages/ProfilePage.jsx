import React, { useEffect, useState } from 'react'
import { FloppyDisk, Key } from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { authService } from '../services/authService'
import { ROLE_META, USER_STATUS_META, formatDate } from '../utils/formatters'
import { validatePassword, validatePhone, validateRequired, hasErrors } from '../utils/validators'
import FormField from '../components/ui/FormField'
import { GuidedPasswordInput } from '../components/ui/PasswordInput'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [expired, setExpired] = useState(false)
  const until = user?.googlePasswordUntil
  const settingPassword = !expired && until > Date.now()
  useEffect(() => {
    setExpired(false)
    if (!until) return
    const timer = setTimeout(() => setExpired(true), Math.max(0, until - Date.now()))
    return () => clearTimeout(timer)
  }, [until])
  const toast = useToast()

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [profileErrors, setProfileErrors] = useState({})
  const [savingProfile, setSavingProfile] = useState(false)

  useEffect(() => {
    setFullName(user?.full_name || '')
    setPhone(user?.phone || '')
    setProfileErrors({})
  }, [user?.id, user?.full_name, user?.phone])

  const [pwForm, setPwForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  })
  const [pwErrors, setPwErrors] = useState({})
  const [savingPw, setSavingPw] = useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    const errs = {
      full_name: validateRequired(fullName, 'họ và tên'),
      phone: validatePhone(phone),
    }
    setProfileErrors(errs)
    if (hasErrors(errs)) return

    setSavingProfile(true)
    try {
      const res = await authService.updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
      })
      updateUser(res.user)
      toast.success('Đã cập nhật thông tin hồ sơ.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  const updatePasswordField = (field, value) => {
    setPwForm(prev => ({ ...prev, [field]: value }))
    setPwErrors(prev => ({
      ...prev, [field]: '',
      ...(field === 'new_password' && { confirm_password: '' }),
    }))
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    const errs = {
      current_password: settingPassword || pwForm.current_password.trim() ? ''
        : 'Vui lòng nhập mật khẩu hiện tại.',
      new_password: validatePassword(pwForm.new_password, 'mật khẩu mới'),
      confirm_password:
        pwForm.confirm_password !== pwForm.new_password ? 'Mật khẩu xác nhận không khớp.' : '',
    }
    setPwErrors(errs)
    if (hasErrors(errs)) return

    setSavingPw(true)
    try {
      await authService.changePassword({
        current_password: settingPassword ? undefined : pwForm.current_password,
        new_password: pwForm.new_password,
      })
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
      if (until) updateUser(previous => ({ ...previous, googlePasswordUntil: null }))
      toast.success(settingPassword ? 'Đã đặt mật khẩu đăng nhập thư viện.' : 'Đã đổi mật khẩu thành công.')
    } catch (err) {
      if (settingPassword && err.status === 409) updateUser(previous => ({ ...previous, googlePasswordUntil: null }))
      toast.error(err.message)
    } finally {
      setSavingPw(false)
    }
  }

  const roleMeta = ROLE_META[user?.role] || { label: user?.role, tone: 'neutral' }
  const statusMeta = USER_STATUS_META[user?.status] || { label: user?.status, tone: 'neutral' }

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Tài khoản cá nhân</div>
          <h1>Hồ sơ của tôi</h1>
        </div>
      </section>

      <div className="two-col-grid">
        <div className="card card--padded">
          <h2 style={{ marginBottom: 'var(--space-4)' }}>Thông tin hồ sơ</h2>

          <div className="meta-list profile-meta-list" style={{ marginBottom: 'var(--space-5)' }}>
            <div>
              <div className="meta-item__label">Email đăng nhập</div>
              <div className="meta-item__value">{user?.email}</div>
            </div>
            <div>
              <div className="meta-item__label">Vai trò</div>
              <div className="meta-item__value" style={{ marginTop: '0.25rem' }}>
                <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
              </div>
            </div>
            <div>
              <div className="meta-item__label">Trạng thái</div>
              <div className="meta-item__value" style={{ marginTop: '0.25rem' }}>
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              </div>
            </div>
            <div>
              <div className="meta-item__label">Ngày tham gia</div>
              <div className="meta-item__value">{formatDate(user?.created_at)}</div>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleSaveProfile} noValidate>
            <FormField id="profile-name" label="Họ và tên" required error={profileErrors.full_name}>
              <input
                id="profile-name"
                type="text"
                className={`field__input ${profileErrors.full_name ? 'field__input--error' : ''}`}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </FormField>

            <FormField id="profile-phone" label="Số điện thoại" error={profileErrors.phone}>
              <input
                id="profile-phone"
                type="tel"
                className={`field__input ${profileErrors.phone ? 'field__input--error' : ''}`}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912 345 678"
              />
            </FormField>

            <div>
              <Button type="submit" variant="primary" disabled={savingProfile}>
                <FloppyDisk size={16} aria-hidden="true" />
                {savingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        </div>

        <div className="card card--padded">
          <h2 style={{ marginBottom: 'var(--space-4)' }}>{settingPassword ? 'Đặt mật khẩu thư viện' : 'Đổi mật khẩu'}</h2>

          <form className="form-stack" onSubmit={handleChangePassword} noValidate>
            {!settingPassword && <FormField
              id="pw-current"
              label="Mật khẩu hiện tại"
              required
              error={pwErrors.current_password}
            >
              <GuidedPasswordInput
                id="pw-current"
                autoComplete="current-password"
                hasError={Boolean(pwErrors.current_password)}
                value={pwForm.current_password}
                onChange={(e) => updatePasswordField('current_password', e.target.value)}
              />
            </FormField>}
            {expired && <p role="status" className="field__hint">Đã hết 10 phút. Bạn có thể đăng nhập lại bằng Google để đặt mật khẩu.</p>}

            <FormField id="pw-new" label="Mật khẩu mới" required error={pwErrors.new_password}>
              <GuidedPasswordInput
                id="pw-new"
                autoComplete="new-password"
                hasError={Boolean(pwErrors.new_password)}
                value={pwForm.new_password}
                onChange={(e) => updatePasswordField('new_password', e.target.value)}
              />
            </FormField>

            <FormField
              id="pw-confirm"
              label="Xác nhận mật khẩu mới"
              required
              error={pwErrors.confirm_password}
            >
              <GuidedPasswordInput
                id="pw-confirm"
                confirmWith={pwForm.new_password}
                autoComplete="new-password"
                hasError={Boolean(pwErrors.confirm_password)}
                value={pwForm.confirm_password}
                onChange={(e) => updatePasswordField('confirm_password', e.target.value)}
              />
            </FormField>

            <div>
              <Button type="submit" variant="secondary" disabled={savingPw}>
                <Key size={16} aria-hidden="true" />
                {savingPw ? 'Đang cập nhật...' : settingPassword ? 'Đặt mật khẩu' : 'Cập nhật mật khẩu'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
