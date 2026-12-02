import React, { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  Books,
  ClipboardText,
  ChartBar,
  ChatCenteredText,
  Users,
  ShieldCheck,
  UserCircle,
  SignOut,
  SignIn,
  UserPlus,
  List,
  X,
  ArrowCounterClockwise,
  Archive,
  Swatches,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { USE_MOCK_API, resetMockDatabase } from '../../services/apiClient'
import { ROLE_META } from '../../utils/formatters'
import Button from '../ui/Button'

const QUICK_ROLES = [
  { key: 'guest', label: 'Khách', home: '/' },
  { key: 'member', label: 'Bạn đọc', home: '/my-borrows' },
  { key: 'librarian', label: 'Thủ thư', home: '/librarian/borrows' },
  { key: 'admin', label: 'Admin', home: '/admin/users' },
]

function isPathAllowedForRole(pathname, role) {
  if (pathname === '/' || pathname.startsWith('/books/')) return true
  if (role === 'guest') return pathname === '/login' || pathname === '/register'
  if (pathname === '/profile') return true
  if (role === 'member') return pathname === '/my-borrows'
  if (role === 'librarian') {
    return (
      pathname.startsWith('/librarian/') ||
      pathname === '/statistics'
    )
  }
  if (role === 'admin') {
    return (
      pathname === '/admin/users' ||
      pathname === '/librarian/borrows' ||
      pathname === '/statistics'
    )
  }
  return false
}

export default function AppShell() {
  const { user, isAuthenticated, logout, switchDemoRole, switchingRole } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthPage = /^\/(login|register)\/*$/i.test(location.pathname)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const currentRoleKey = user?.role || 'guest'

  const navItems = useMemo(() => {
    const items = [
      { to: '/', label: 'Danh mục sách', icon: <Books size={17} aria-hidden="true" />, end: true },
    ]

    if (!user) return items

    if (user.role === 'member') {
      items.push({
        to: '/my-borrows',
        label: 'Phiếu mượn của tôi',
        icon: <ClipboardText size={17} aria-hidden="true" />,
      })
    }

    if (user.role === 'librarian') {
      items.push(
        {
          to: '/librarian/inventory',
          label: 'Quản lý kho',
          icon: <Archive size={17} aria-hidden="true" />,
        },
        {
          to: '/librarian/borrows',
          label: 'Duyệt mượn & trả',
          icon: <ClipboardText size={17} aria-hidden="true" />,
        },
        {
          to: '/librarian/reviews',
          label: 'Kiểm duyệt đánh giá',
          icon: <ChatCenteredText size={17} aria-hidden="true" />,
        },
        {
          to: '/librarian/members',
          label: 'Bạn đọc',
          icon: <Users size={17} aria-hidden="true" />,
        },
        {
          to: '/statistics',
          label: 'Thống kê',
          icon: <ChartBar size={17} aria-hidden="true" />,
        }
      )
    }

    if (user.role === 'admin') {
      items.push(
        {
          to: '/admin/users',
          label: 'Tài khoản & quyền',
          icon: <ShieldCheck size={17} aria-hidden="true" />,
        },
        {
          to: '/librarian/borrows',
          label: 'Lịch sử mượn trả',
          icon: <ClipboardText size={17} aria-hidden="true" />,
        },
        {
          to: '/statistics',
          label: 'Thống kê',
          icon: <ChartBar size={17} aria-hidden="true" />,
        }
      )
    }

    return items
  }, [user])

  const handleQuickRoleSwitch = async (targetRole) => {
    if (targetRole === currentRoleKey || switchingRole) return
    try {
      const nextUser = await switchDemoRole(targetRole)
      setMobileMenuOpen(false)

      const meta = QUICK_ROLES.find((r) => r.key === targetRole)
      toast.info(
        nextUser
          ? `Đã chuyển sang vai trò ${meta?.label} (${nextUser.full_name}).`
          : 'Đã chuyển sang chế độ Khách (chưa đăng nhập).'
      )

      // Nếu trang hiện tại không thuộc quyền của vai trò mới (hoặc đang ở trang login/register), điều hướng sang màn hình chính của vai trò đó
      if (isAuthPage || !isPathAllowedForRole(location.pathname, targetRole)) {
        navigate(meta?.home || '/', { replace: true })
      }
    } catch (err) {
      toast.error(err.message || 'Không thể chuyển vai trò demo.')
    }
  }

  const handleLogout = async () => {
    await logout()
    setMobileMenuOpen(false)
    toast.info('Bạn đã đăng xuất khỏi hệ thống.')
    navigate('/')
  }

  const handleResetDemo = () => {
    resetMockDatabase()
    toast.success('Đã khôi phục dữ liệu mẫu ban đầu.')
    window.location.reload()
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Chuyển đến nội dung chính
      </a>

      {USE_MOCK_API ? (
        <div className="demo-banner" role="region" aria-label="Chuyển nhanh vai trò xem trước giao diện">
          <div className="demo-banner__inner">
            <span className="demo-banner__text">
              <Swatches size={15} aria-hidden="true" />
              <span>
                <strong>Chế độ xem trước UI</strong> (dữ liệu mẫu cục bộ)
              </span>
            </span>

            <div className="demo-banner__actions">
              <span className="role-switcher__label" id="role-switch-label">
                Chuyển nhanh vai trò:
              </span>
              <div className="role-switcher" role="group" aria-labelledby="role-switch-label">
                {QUICK_ROLES.map((item) => {
                  const active = currentRoleKey === item.key
                  return (
                    <button
                      key={item.key}
                      type="button"
                      disabled={switchingRole}
                      aria-pressed={active}
                      className={`role-switcher__btn ${active ? 'role-switcher__btn--active' : ''}`}
                      onClick={() => handleQuickRoleSwitch(item.key)}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>

              <button
                type="button"
                className="demo-banner__btn"
                onClick={handleResetDemo}
                title="Đặt lại toàn bộ dữ liệu mẫu về trạng thái ban đầu"
              >
                <ArrowCounterClockwise
                  size={13}
                  aria-hidden="true"
                  style={{ verticalAlign: '-2px', marginRight: '4px' }}
                />
                Reset mẫu
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="brand" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand__mark" aria-hidden="true">
              <BookOpen size={20} weight="fill" />
            </span>
            <span>
              <span className="brand__title">Thư viện Cộng đồng</span>
              <span className="brand__subtitle">Tra cứu &amp; Lưu thông sách</span>
            </span>
          </Link>

          <div className="topbar__actions">
            {isAuthenticated ? (
              <>
                <Link to="/profile" className="user-pill" title="Quản lý hồ sơ cá nhân">
                  <UserCircle size={20} weight="duotone" aria-hidden="true" />
                  <span className="user-pill__name">{user.full_name}</span>
                  <span className="user-pill__role">{ROLE_META[user.role]?.label || user.role}</span>
                </Link>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="hide-mobile">
                  <SignOut size={16} aria-hidden="true" />
                  Đăng xuất
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--ghost btn--sm">
                  <SignIn size={16} aria-hidden="true" />
                  Đăng nhập
                </Link>
                <Link to="/register" className="btn btn--primary btn--sm hide-mobile">
                  <UserPlus size={16} aria-hidden="true" />
                  Đăng ký
                </Link>
              </>
            )}

            {!isAuthPage && (
              <button
                type="button"
                className="mobile-menu-btn"
                aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                {mobileMenuOpen ? <X size={20} aria-hidden="true" /> : <List size={20} aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>

        {!isAuthPage && mobileMenuOpen ? (
          <nav className="mobile-drawer" aria-label="Điều hướng di động">
            <div className="mobile-drawer__links">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
            <div className="mobile-drawer__divider" />
            <div className="mobile-drawer__links">
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
                  >
                    <UserCircle size={17} aria-hidden="true" />
                    <span>Hồ sơ ({user.full_name})</span>
                  </NavLink>
                  <button
                    type="button"
                    className="nav-link"
                    onClick={handleLogout}
                    style={{ border: 'none', background: 'transparent', textAlign: 'left' }}
                  >
                    <SignOut size={17} aria-hidden="true" />
                    <span>Đăng xuất</span>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
                    <SignIn size={17} aria-hidden="true" />
                    <span>Đăng nhập</span>
                  </Link>
                  <Link to="/register" className="nav-link" onClick={() => setMobileMenuOpen(false)}>
                    <UserPlus size={17} aria-hidden="true" />
                    <span>Đăng ký tài khoản bạn đọc</span>
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <div className="app-body">
        {!isAuthPage && (
          <aside className="app-sidebar">
            <nav className="desktop-nav" aria-label="Điều hướng chính">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        )}

        <main id="main-content" className="main-content">
          <Outlet />
        </main>
      </div>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>
            <strong>Hệ thống Quản lý Thư viện</strong> — Tra cứu sách, mượn trả theo mã vạch và kiểm duyệt đánh giá.
          </span>
        </div>
      </footer>
    </div>
  )
}
