import React, { useCallback, useEffect, useState } from 'react'
import Pagination, { usePagination } from '../components/ui/Pagination'
import { MagnifyingGlass, WarningCircle } from '@phosphor-icons/react'
import { userService } from '../services/userService'
import { USER_STATUS_META, formatDate } from '../utils/formatters'
import Badge from '../components/ui/Badge'
import { EmptyState, ErrorState, TableSkeleton } from '../components/ui/StateViews'

export default function MembersDirectoryPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadMembers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await userService.getUsers({ search, status: statusFilter })
      setMembers(res.items || [])
    } catch (err) {
      setError(err.message || 'Không thể tải danh sách bạn đọc.')
    } finally {
      setLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    const t = setTimeout(() => loadMembers(), 160)
    return () => clearTimeout(t)
  }, [loadMembers])

  const list = usePagination(members, [search, statusFilter])

  return (
    <div>
      <section className="page-header">
        <div>
          <div className="page-header__eyebrow">Danh bạ bạn đọc</div>
          <h1>Danh sách bạn đọc</h1>
          <p className="page-header__desc">
            Tra cứu thông tin liên hệ, số phiếu đang mở và tình trạng sách quá hạn của các tài khoản bạn đọc.
          </p>
        </div>
      </section>

      <div className="toolbar">
        <div className="toolbar__search">
          <MagnifyingGlass size={18} className="toolbar__search-icon" aria-hidden="true" />
          <label htmlFor="members-search" className="sr-only">
            Tìm bạn đọc theo tên, email hoặc số điện thoại
          </label>
          <input
            id="members-search"
            type="search"
            className="field__input"
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="toolbar__select">
          <label htmlFor="members-status" className="sr-only">
            Lọc theo trạng thái tài khoản
          </label>
          <select
            id="members-status"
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
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadMembers} />
      ) : members.length === 0 ? (
        <EmptyState
          title="Không tìm thấy bạn đọc nào"
          description="Thử nhập từ khóa khác hoặc bỏ bộ lọc trạng thái."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Họ tên &amp; Email</th>
                <th>Điện thoại</th>
                <th>Trạng thái</th>
                <th>Phiếu đang mở</th>
                <th>Quá hạn</th>
                <th>Tổng lượt mượn</th>
                <th>Ngày đăng ký</th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((m) => {
                const statusMeta = USER_STATUS_META[m.status] || { label: m.status, tone: 'neutral' }
                return (
                  <tr key={m.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.full_name}</div>
                      <div className="text-xs text-muted">{m.email}</div>
                    </td>
                    <td className="text-sm">{m.phone || '—'}</td>
                    <td>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </td>
                    <td>
                      <strong>{m.active_loans}</strong> / 3
                    </td>
                    <td>
                      {m.overdue_loans > 0 ? (
                        <Badge tone="danger" icon={<WarningCircle size={13} weight="fill" />}>
                          {m.overdue_loans} quá hạn
                        </Badge>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                    <td>{m.total_loans}</td>
                    <td className="text-sm text-muted">{formatDate(m.created_at)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && <Pagination list={list} label="bạn đọc" />}
    </div>
  )
}
