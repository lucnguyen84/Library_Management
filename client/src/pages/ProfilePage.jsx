import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FloppyDisk, Key, SignOut } from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { authService } from '../services/authService'
import { ROLE_META, USER_STATUS_META, formatDate } from '../utils/formatters'
import { validatePassword, validatePhone, validateRequired, hasErrors } from '../utils/validators'
import FormField from '../components/ui/FormField'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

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

  const handleChangePassword = async (e) => {
    e.preventDefault()
    const errs = {
      current_password: validateRequired(pwForm.current_password, 'mật khẩu hiện tại'),
      new_password: validatePassword(pwForm.new_password, 'mật khẩu mới'),
      confirm_password:
        pwForm.confirm_password !== pwForm.new_password ? 'Mật khẩu xác nhận không khớp.' : '',
    }
    setPwErrors(errs)
    if (hasErrors(errs)) return

    setSavingPw(true)
    try {
      await authService.changePassword({
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      })
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
      toast.success('Đã đổi mật khẩu thành công.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSavingPw(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    toast.info('Bạn đã đăng xuất.')
    navigate('/')
  }

  const roleMeta = ROLE_META[user?.role] || { label: user?.role, tone: 'neutral' }
  const statusMeta = USER_STATUS_META[user?.status] || { label: user?.status, tone: 'neutral' }

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Tài khoản cá nhân</div>
          <h1>Hồ sơ của tôi</h1>
          <p className="page-header__desc">
            Cập nhật thông tin liên hệ, đổi mật khẩu đăng nhập và xem vai trò được cấp trong hệ thống.
          </p>
        </div>
        <Button variant="danger-outline" onClick={handleLogout}>
          <SignOut size={16} aria-hidden="true" />
          Đăng xuất
        </Button>
      </section>

      <div className="two-col-grid">
        <div className="card card--padded">
          <h2 style={{ marginBottom: 'var(--space-4)' }}>Thông tin hồ sơ</h2>

          <div className="meta-list" style={{ marginBottom: 'var(--space-5)' }}>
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
          <h2 style={{ marginBottom: 'var(--space-2)' }}>Đổi mật khẩu</h2>
          <p className="text-sm text-muted" style={{ marginBottom: 'var(--space-4)' }}>
            Sử dụng mật khẩu mạnh từ 6 ký tự trở lên để bảo vệ tài khoản thư viện.
          </p>

          <form className="form-stack" onSubmit={handleChangePassword} noValidate>
            <FormField
              id="pw-current"
              label="Mật khẩu hiện tại"
              required
              error={pwErrors.current_password}
            >
              <input
                id="pw-current"
                type="password"
                autoComplete="current-password"
                className={`field__input ${pwErrors.current_password ? 'field__input--error' : ''}`}
                value={pwForm.current_password}
                onChange={(e) => setPwForm((p) => ({ ...p, current_password: e.target.value }))}
              />
            </FormField>

            <FormField id="pw-new" label="Mật khẩu mới" required error={pwErrors.new_password}>
              <input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                className={`field__input ${pwErrors.new_password ? 'field__input--error' : ''}`}
                value={pwForm.new_password}
                onChange={(e) => setPwForm((p) => ({ ...p, new_password: e.target.value }))}
              />
            </FormField>

            <FormField
              id="pw-confirm"
              label="Xác nhận mật khẩu mới"
              required
              error={pwErrors.confirm_password}
            >
              <input
                id="pw-confirm"
                type="password"
                autoComplete="new-password"
                className={`field__input ${pwErrors.confirm_password ? 'field__input--error' : ''}`}
                value={pwForm.confirm_password}
                onChange={(e) => setPwForm((p) => ({ ...p, confirm_password: e.target.value }))}
              />
            </FormField>

            <div>
              <Button type="submit" variant="secondary" disabled={savingPw}>
                <Key size={16} aria-hidden="true" />
                {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
