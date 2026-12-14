import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { Link } from 'react-router-dom'
import {
  Clock,
  BookOpen,
  WarningCircle,
  CheckCircle,
  Users,
  UserPlus,
  Archive,
} from '@phosphor-icons/react'
import { statsService } from '../services/statsService'
import { useAuth } from '../context/AuthContext'
import { ROLE_META, USER_STATUS_META, formatDate } from '../utils/formatters'
import Badge from '../components/ui/Badge'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

function MetricBar({ label, value, max, tone = 'primary' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="bar-row">
      <div className="bar-row__label">
        <span>{label}</span>
        <strong>
          {value} <span className="text-xs text-muted">({pct}%)</span>
        </strong>
      </div>
      <div className="bar-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className={`bar-fill ${tone !== 'primary' ? `bar-fill--${tone}` : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export default function StatisticsPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await statsService.getOverview()
      setData(res)
    } catch (err) {
      setError(err.message || 'Không thể tải báo cáo thống kê.')
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.role])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const overdueList = usePagination(data?.operations.overdueRecords || [], [user?.id])
  const categoryList = usePagination(data?.operations.categoryDistribution || [], [user?.id])

  if (loading) return <TableSkeleton rows={6} />
  if (error || !data) return <ErrorState message={error} onRetry={loadStats} />

  const { operations, accounts } = data
  const copyTotal = operations.copyBreakdown.total || 1
  const maxCatBooks = Math.max(1, ...operations.categoryDistribution.map((c) => c.bookCount))

  return (
    <div className="form-stack" style={{ gap: 'var(--space-6)' }}>
      <section className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-header__eyebrow">Báo cáo &amp; Tổng quan</div>
          <h1>Thống kê hoạt động thư viện</h1>
          <p className="page-header__desc">
            {user?.role === 'admin'
              ? 'Tổng quan nghiệp vụ lưu thông sách, tình trạng kho và cơ cấu tài khoản người dùng toàn hệ thống.'
              : 'Theo dõi tình hình phiếu chờ duyệt, đang mượn, quá hạn và phân bổ bản sao vật lý trong kho.'}
          </p>
        </div>
      </section>

      {/* Operational KPI cards */}
      <section aria-label="Chỉ số nghiệp vụ mượn trả">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card__top">
              <span>Phiếu chờ duyệt</span>
              <Clock size={18} color="var(--color-warning)" aria-hidden="true" />
            </div>
            <div className="stat-card__value">{operations.pendingCount}</div>
            <div className="stat-card__sub">Đang chờ thủ thư xử lý tại quầy</div>
          </div>

          <div className="stat-card">
            <div className="stat-card__top">
              <span>Đang cho mượn</span>
              <BookOpen size={18} color="var(--color-info)" aria-hidden="true" />
            </div>
            <div className="stat-card__value">{operations.borrowingCount}</div>
            <div className="stat-card__sub">Bao gồm cả phiếu quá hạn chưa trả</div>
          </div>

          <div className="stat-card">
            <div className="stat-card__top">
              <span>Phiếu quá hạn</span>
              <WarningCircle size={18} color="var(--color-danger)" aria-hidden="true" />
            </div>
            <div
              className="stat-card__value"
              style={{ color: operations.overdueCount > 0 ? 'var(--color-danger)' : undefined }}
            >
              {operations.overdueCount}
            </div>
            <div className="stat-card__sub">Cần nhắc bạn đọc hoàn trả sớm</div>
          </div>

          <div className="stat-card">
            <div className="stat-card__top">
              <span>Lượt trả hoàn tất</span>
              <CheckCircle size={18} color="var(--color-success)" aria-hidden="true" />
            </div>
            <div className="stat-card__value">{operations.returnedCount}</div>
            <div className="stat-card__sub">Tổng số đầu sách: {operations.totalBooks}</div>
          </div>
        </div>
      </section>

      {/* Copy breakdown + Category distribution */}
      <div className="two-col-grid">
        <section className="card card--padded form-stack">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2>Tình trạng bản sao vật lý</h2>
            <Badge tone="neutral" icon={<Archive size={13} />}>
              Tổng {operations.copyBreakdown.total} cuốn
            </Badge>
          </div>
          <div className="form-stack" style={{ gap: 'var(--space-3)' }}>
            <MetricBar label="Sẵn sàng cho mượn (available)" value={operations.copyBreakdown.available} max={copyTotal} tone="success" />
            <MetricBar label="Đang giữ chờ nhận" value={operations.copyBreakdown.reserved || 0} max={copyTotal} tone="accent" />
            <MetricBar label="Đang cho mượn (borrowed)" value={operations.copyBreakdown.borrowed} max={copyTotal} tone="primary" />
            <MetricBar label="Hư hỏng (damaged)" value={operations.copyBreakdown.damaged} max={copyTotal} tone="accent" />
            <MetricBar label="Mất sách (lost)" value={operations.copyBreakdown.lost} max={copyTotal} tone="danger" />
          </div>
        </section>

        <section className="card card--padded form-stack">
          <h2>Phân bổ theo thể loại</h2>
          <div className="form-stack" style={{ gap: 'var(--space-3)' }}>
            {categoryList.items.map((cat) => (
              <MetricBar
                key={cat.id}
                label={`${cat.name} (${cat.borrowCount} lượt mượn)`}
                value={cat.bookCount}
                max={maxCatBooks}
                tone="primary"
              />
            ))}
          </div>
          <Pagination list={categoryList} label="phân bổ theo thể loại" />
        </section>
      </div>

      {/* Overdue spotlight */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Danh sách phiếu đang quá hạn ({operations.overdueRecords.length})</h2>
            <p className="text-xs text-muted">Các phiếu đang mượn có hạn trả trước ngày hôm nay.</p>
          </div>
          <Link to="/librarian/borrows" className="btn btn--secondary btn--sm">
            Mở màn hình mượn trả
          </Link>
        </div>
        {operations.overdueRecords.length === 0 ? (
          <div className="card__body">
            <EmptyState
              title="Không có phiếu quá hạn"
              description="Tất cả sách đang cho mượn đều còn trong thời hạn quy định."
            />
          </div>
        ) : (
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bạn đọc</th>
                  <th>Đầu sách</th>
                  <th>Mã vạch</th>
                  <th>Hạn trả</th>
                </tr>
              </thead>
              <tbody>
                {overdueList.items.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{rec.user_name}</div>
                      <div className="text-xs text-muted">{rec.user_email}</div>
                    </td>
                    <td>
                      <Link to={`/books/${rec.book_id}`} style={{ fontWeight: 600 }}>
                        {rec.book_title}
                      </Link>
                    </td>
                    <td className="mono">{rec.copy_barcode}</td>
                    <td style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
                      {formatDate(rec.due_date)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination list={overdueList} label="phiếu quá hạn" />
      </section>

      {/* Admin-only Account Statistics */}
      {accounts ? (
        <section className="form-stack" aria-labelledby="admin-account-stats">
          <div>
            <div className="page-header__eyebrow">Riêng cho Quản trị viên</div>
            <h2 id="admin-account-stats">Thống kê tài khoản người dùng</h2>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card__top">
                <span>Tổng tài khoản</span>
                <Users size={18} aria-hidden="true" />
              </div>
              <div className="stat-card__value">{accounts.totalUsers}</div>
              <div className="stat-card__sub">
                {accounts.activeUsers} hoạt động · {accounts.lockedUsers} bị khóa
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-card__top">
                <span>Tài khoản mới (30 ngày)</span>
                <UserPlus size={18} color="var(--color-accent)" aria-hidden="true" />
              </div>
              <div className="stat-card__value">{accounts.newLast30Days}</div>
              <div className="stat-card__sub">Đăng ký hoặc được cấp mới gần đây</div>
            </div>

            <div className="stat-card">
              <div className="stat-card__top">
                <span>Cơ cấu vai trò</span>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                <Badge tone="neutral">Bạn đọc: {accounts.byRole.member}</Badge>
                <Badge tone="info">Thủ thư: {accounts.byRole.librarian}</Badge>
                <Badge tone="warning">Admin: {accounts.byRole.admin}</Badge>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card__header">
              <h3>Tài khoản mới nhất</h3>
              <Link to="/admin/users" className="btn btn--secondary btn--sm">
                Quản lý tài khoản
              </Link>
            </div>
            <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Họ tên</th>
                    <th>Email</th>
                    <th>Vai trò</th>
                    <th>Trạng thái</th>
                    <th>Ngày tạo</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.recentUsers.map((u) => {
                    const roleMeta = ROLE_META[u.role] || { label: u.role, tone: 'neutral' }
                    const statusMeta = USER_STATUS_META[u.status] || { label: u.status, tone: 'neutral' }
                    return (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                        <td className="text-sm text-muted">{u.email}</td>
                        <td>
                          <Badge tone={roleMeta.tone}>{roleMeta.label}</Badge>
                        </td>
                        <td>
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>
                        <td className="text-sm text-muted">{formatDate(u.created_at)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
