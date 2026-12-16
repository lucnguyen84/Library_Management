import React, { Suspense, useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { TableSkeleton } from '../ui/StateViews'
import ReadingAssistant from '../ReadingAssistant'
import LibraryFooter from './LibraryFooter'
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
  Archive,
} from '@phosphor-icons/react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { ROLE_META } from '../../utils/formatters'
import Button from '../ui/Button'

export default function AppShell() {
  const { user, isAuthenticated, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthPage = /^\/(login|register|forgot-password)\/*$/i.test(location.pathname)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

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

  const handleLogout = async () => {
    await logout()
    setMobileMenuOpen(false)
    toast.info('Bạn đã đăng xuất khỏi hệ thống.')
    navigate('/')
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Chuyển đến nội dung chính
      </a>

      <header className="topbar">
        <div className="topbar__inner">
          {!isAuthPage && (
            <button type="button" className="btn btn--ghost btn--sm sidebar-toggle"
              aria-controls="desktop-sidebar" aria-expanded={sidebarOpen}
              aria-label={sidebarOpen ? 'Ẩn thanh bên' : 'Mở thanh bên'}
              title={sidebarOpen ? 'Ẩn thanh bên' : 'Mở thanh bên'}
              onClick={() => setSidebarOpen(open => !open)}>
              <List size={22} aria-hidden="true" />
            </button>
          )}
          <Link to="/" className="brand" onClick={() => setMobileMenuOpen(false)}>
            <span className="brand__mark" aria-hidden="true">
              <BookOpen size={20} weight="fill" />
            </span>
            <span>
              <span className="brand__title">Thư viện Công cộng</span>
              <span className="brand__subtitle">Không gian tri thức cho mọi người</span>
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
                    <span>Đăng ký tài khoản</span>
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <div className="app-body">
        {!isAuthPage && (
          <aside className="app-sidebar" id="desktop-sidebar" hidden={!sidebarOpen}>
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
          <Suspense fallback={<TableSkeleton rows={4} />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {!isAuthPage && <ReadingAssistant key={user?.id ?? 'guest'} />}
      <LibraryFooter />
    </div>
  )
}
