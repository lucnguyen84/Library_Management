import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import {
  MagnifyingGlass,
  UserPlus,
  Lock,
  LockOpen,
  ShieldCheck,
} from '@phosphor-icons/react'
import { userService } from '../services/userService'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { ROLE_META, USER_STATUS_META, formatDate } from '../utils/formatters'
import {
  validateEmail,
  validatePassword,
  validatePhone,
  validateRequired,
  hasErrors,
} from '../utils/validators'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import FormField from '../components/ui/FormField'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

const EMPTY_USER = {
  full_name: '',
  email: '',
  phone: '',
  password: '',
  role: 'librarian',
}

export default function UserManagementPage() {
  const { user: currentUser } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_USER)
  const [fieldErrors, setFieldErrors] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [creating, setCreating] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await userService.getUsers({
        search,
        role: roleFilter,
        status: statusFilter,
      })
      setUsers(res.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách tài khoản.')
    } finally {
      setLoading(false)
    }
  }, [search, roleFilter, statusFilter])

  useEffect(() => {
    const t = setTimeout(() => loadUsers(), 160)
    return () => clearTimeout(t)
  }, [loadUsers])

  const openCreateModal = () => {
    setForm(EMPTY_USER)
    setFieldErrors({})
    setCreateOpen(true)
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    const errs = {
      full_name: validateRequired(form.full_name, 'họ và tên'),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
    }
    setFieldErrors(errs)
    if (hasErrors(errs)) return

    setCreating(true)
    try {
      await userService.createUser({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role: form.role,
      })
      toast.success(`Đã tạo tài khoản ${ROLE_META[form.role]?.label} cho ${form.full_name}.`)
      setCreateOpen(false)
      await loadUsers()
    } catch (err) {
      if (err.details) setFieldErrors(err.details)
      else if (err.status === 409) setFieldErrors({ email: err.message })
      toast.error(err.message)
    } finally {
      setCreating(false)
    }
  }

  const handleRoleChange = async (target, newRole) => {
    if (target.role === newRole) return
    setBusyId(target.id)
    try {
      await userService.updateUserRole(target.id, newRole)
      toast.success(`Đã chuyển vai trò của ${target.full_name} thành ${ROLE_META[newRole]?.label}.`)
      await loadUsers()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleStatus = async (target) => {
    const nextStatus = target.status === 'active' ? 'locked' : 'active'
    setBusyId(target.id)
    try {
      await userService.updateUserStatus(target.id, nextStatus)
      toast.success(
        nextStatus === 'locked'
          ? `Đã khóa tài khoản ${target.full_name}.`
          : `Đã mở khóa tài khoản ${target.full_name}.`
      )
      await loadUsers()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const list = usePagination(users, [search, roleFilter, statusFilter])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Quản trị hệ thống</div>
          <h1>Quản lý tài khoản và phân quyền</h1>
          
        </div>
        <Button variant="primary" onClick={openCreateModal}>
          <UserPlus size={16} aria-hidden="true" />
          Tạo tài khoản mới
        </Button>
      </section>

      <div className="toolbar">
        <div className="toolbar__search">
          <MagnifyingGlass size={18} className="toolbar__search-icon" aria-hidden="true" />
          <label htmlFor="admin-user-search" className="sr-only">
            Tìm tài khoản theo tên, email hoặc điện thoại
          </label>
          <input
            id="admin-user-search"
            type="search"
            className="field__input"
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="toolbar__select">
          <label htmlFor="admin-role-filter" className="sr-only">
            Lọc theo vai trò
          </label>
          <select
            id="admin-role-filter"
            className="field__select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">Tất cả vai trò</option>
            <option value="member">Bạn đọc</option>
            <option value="librarian">Thủ thư</option>
            <option value="admin">Quản trị viên</option>
          </select>
        </div>

        <div className="toolbar__select">
          <label htmlFor="admin-status-filter" className="sr-only">
            Lọc theo trạng thái
          </label>
          <select
            id="admin-status-filter"
            className="field__select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Mọi trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Đã khóa</option>
          </select>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState
          title="Không tìm thấy tài khoản nào"
          description="Thử thay đổi bộ lọc vai trò, trạng thái hoặc từ khóa tìm kiếm."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Điện thoại</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((u) => {
                const isSelf = u.id === currentUser?.id
                const statusMeta = USER_STATUS_META[u.status] || { label: u.status, tone: 'neutral' }
                return (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <strong>{u.full_name}</strong>
                        {isSelf ? (
                          <Badge tone="info" icon={<ShieldCheck size={12} weight="fill" />}>
                            Bạn
                          </Badge>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted">{u.email}</div>
                    </td>
                    <td className="text-sm">{u.phone || '—'}</td>
                    <td>
                      <label htmlFor={`role-${u.id}`} className="sr-only">
                        Vai trò của {u.full_name}
                      </label>
                      <select
                        id={`role-${u.id}`}
                        className="field__select"
                        style={{ minHeight: '34px', width: '150px', fontSize: '0.84rem' }}
                        value={u.role}
                        disabled={isSelf || busyId === u.id}
                        title={isSelf ? 'Không thể tự thay đổi vai trò của chính mình' : 'Đổi vai trò'}
                        onChange={(e) => handleRoleChange(u, e.target.value)}
                      >
                        <option value="member">Bạn đọc</option>
                        <option value="librarian">Thủ thư</option>
                        <option value="admin">Quản trị viên</option>
                      </select>
                    </td>
                    <td>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </td>
                    <td className="text-sm text-muted">{formatDate(u.created_at)}</td>
                    <td>
                      {isSelf ? (
                        <span className="text-xs text-muted">Được bảo vệ (tài khoản hiện tại)</span>
                      ) : (
                        <Button
                          variant={u.status === 'active' ? 'danger-outline' : 'secondary'}
                          size="sm"
                          disabled={busyId === u.id}
                          onClick={() => handleToggleStatus(u)}
                        >
                          {u.status === 'active' ? (
                            <>
                              <Lock size={14} aria-hidden="true" />
                              Khóa tài khoản
                            </>
                          ) : (
                            <>
                              <LockOpen size={14} aria-hidden="true" />
                              Mở khóa
                            </>
                          )}
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="tài khoản" />}

      {/* CREATE ACCOUNT MODAL */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo tài khoản mới"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={creating}>
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="admin-create-user" disabled={creating}>
              {creating ? 'Đang tạo...' : 'Tạo tài khoản'}
            </Button>
          </>
        }
      >
        <form id="admin-create-user" className="form-stack" onSubmit={handleCreateUser} noValidate>
          <FormField id="cu-name" label="Họ và tên" required error={fieldErrors.full_name}>
            <input
              id="cu-name"
              className={`field__input ${fieldErrors.full_name ? 'field__input--error' : ''}`}
              value={form.full_name}
              onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
              placeholder="Trần Thị Mai"
            />
          </FormField>

          <FormField id="cu-email" label="Email" required error={fieldErrors.email}>
            <input
              id="cu-email"
              type="email"
              className={`field__input ${fieldErrors.email ? 'field__input--error' : ''}`}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="thuthu@library.local"
            />
          </FormField>

          <div className="form-grid-2">
            <FormField id="cu-phone" label="Số điện thoại" error={fieldErrors.phone}>
              <input
                id="cu-phone"
                type="tel"
                className={`field__input ${fieldErrors.phone ? 'field__input--error' : ''}`}
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="0912 345 678"
              />
            </FormField>

            <FormField id="cu-role" label="Vai trò" required>
              <select
                id="cu-role"
                className="field__select"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              >
                <option value="librarian">Thủ thư (librarian)</option>
                <option value="member">Bạn đọc (member)</option>
                <option value="admin">Quản trị viên (admin)</option>
              </select>
            </FormField>
          </div>

          <FormField id="cu-password" label="Mật khẩu ban đầu" required error={fieldErrors.password} hint="Ít nhất 6 ký tự">
            <input
              id="cu-password"
              type="password"
              className={`field__input ${fieldErrors.password ? 'field__input--error' : ''}`}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="••••••••"
            />
          </FormField>
        </form>
      </Modal>
    </div>
  )
}
