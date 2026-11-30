import React from 'react'
import { Link } from 'react-router-dom'
import { LockKey, Compass, ArrowLeft } from '@phosphor-icons/react'
import { ROLE_META } from '../utils/formatters'

export function ForbiddenPage({ requiredRoles = [] }) {
  const labels = requiredRoles.map((r) => ROLE_META[r]?.label || r).join(' hoặc ')

  return (
    <div className="state-box" style={{ maxWidth: '540px', margin: '3rem auto' }} role="alert">
      <div className="state-box__icon" style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)' }}>
        <LockKey size={26} />
      </div>
      <h1>403 — Không có quyền truy cập</h1>
      <p className="state-box__desc">
        Chức năng này chỉ dành cho vai trò <strong>{labels || 'được phân quyền'}</strong>. Tài khoản hiện tại của bạn
        không có quyền thực hiện thao tác trên màn hình này.
      </p>
      <Link to="/" className="btn btn--primary">
        <ArrowLeft size={16} aria-hidden="true" />
        Quay về danh mục sách
      </Link>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="state-box" style={{ maxWidth: '540px', margin: '3rem auto' }}>
      <div className="state-box__icon">
        <Compass size={26} />
      </div>
      <h1>404 — Không tìm thấy trang</h1>
      <p className="state-box__desc">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển. Hãy quay lại danh mục sách chính.
      </p>
      <Link to="/" className="btn btn--primary">
        <ArrowLeft size={16} aria-hidden="true" />
        Về trang chủ
      </Link>
    </div>
  )
}
