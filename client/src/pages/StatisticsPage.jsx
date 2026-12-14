import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen, Books, Users, User, Clock, BookBookmark, Warning, CheckCircle,
  WarningCircle, XCircle, ArrowRight, Hourglass, UserPlus,
} from '@phosphor-icons/react'
import { useAuth } from '../context/AuthContext'
import { statsService } from '../services/statsService'
import { formatDate, formatDateTime, toInputDate, ROLE_META } from '../utils/formatters'
import { ErrorState, TableSkeleton } from '../components/ui/StateViews'
import Pagination, { usePagination } from '../components/ui/Pagination'
import '../styles/statistics.css'

const colors = ['#824738', '#737cc2', '#6aaf92', '#edb456', '#e68181', '#548baa', '#b68aac']
const stockTypes = [
  ['available', 'Sẵn sàng', '#62ad86'], ['borrowed', 'Đang cho mượn', '#698bc5'],
  ['reserved', 'Đang giữ', '#b4a4d2'], ['damaged', 'Hư hỏng', '#eeac4a'], ['lost', 'Bị mất', '#df6864'],
]

function Metric({ icon: Icon, label, value, tone, note }) {
  return <div className="report-metric">
    <span className={'report-icon ' + tone}><Icon size={24} weight="duotone" /></span>
    <div><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
  </div>
}

function ReportTable({ title, columns, rows, action }) {
  return <section className="report-panel">
    <header><h2>{title}</h2>{action}</header>
    <div className="report-scroll">
      <table aria-label={title}>
        <thead><tr>{columns.map(col => <th key={col}>{col}</th>)}</tr></thead>
        <tbody>{rows.map(([id, ...cells]) => <tr key={id}>
          {cells.map((cell, i) => <td key={columns[i]}>{cell}</td>)}
        </tr>)}</tbody>
      </table>
      {!rows.length && <p className="report-empty">Chưa có dữ liệu</p>}
    </div>
  </section>
}

function Distribution({ title, items, total, bars = false }) {
  const list = usePagination(items)
  let offset = 0
  const stops = items.map(({ color, count }) => {
    const from = offset
    offset += count * 100 / (total || 1)
    return color + ' ' + from + '% ' + offset + '%'
  })
  return <section className="report-panel">
    <h2>{title}</h2>
    <div className="report-distribution">
      {!bars && <div className="report-ring" style={{ background: total ? 'conic-gradient(' + stops.join(',') + ')' : undefined }}>
        <div><strong>{total}</strong><small>Bản sách</small></div>
      </div>}
      <div className="report-key">
        {list.items.map(({ name, count, color, borrowCount }) => {
          const percent = Math.round(1000 * count / (total || 1)) / 10
          return <div key={name} title={borrowCount == null ? name : name + ' · ' + borrowCount + ' lượt mượn trong kỳ'}>
            {!bars && <i style={{ background: color }} />}
            <span>{name}</span>
            <b>{count} ({percent}%)</b>
            {bars && <div className="report-track"><div style={{ width: percent + '%' }} /></div>}
          </div>
        })}
      </div>
    </div>
    <Pagination list={list} label={title} />
  </section>
}

function monthsInRange(start, end, operations) {
  const rows = []
  const loans = new Map(operations.monthlyLoans.map(item => [item.month, item.count]))
  const returns = new Map(operations.monthlyReturns.map(item => [item.month, item.count]))
  const date = new Date(start.slice(0, 7) + '-01T00:00:00Z')
  while (date.toISOString().slice(0, 7) <= end.slice(0, 7)) {
    const month = date.toISOString().slice(0, 7)
    rows.push({ month, loans: loans.get(month) || 0, returns: returns.get(month) || 0 })
    date.setUTCMonth(date.getUTCMonth() + 1)
  }
  return rows
}

function Activity({ months }) {
  const max = Math.max(4, ...months.flatMap(m => [m.loans, m.returns]))
  const step = Math.ceil(max / 4)
  const x = i => months.length === 1 ? 180 : 32 + i * 304 / (months.length - 1)
  const y = value => 148 - value * 32 / step
  return <section className="report-panel">
    <h2>Mượn và trả sách theo tháng</h2>
    <div className="report-series"><span>Lượt mượn</span><span>Lượt trả</span></div>
    <svg viewBox="0 0 360 180" role="img" aria-label={months.map(m => `${m.month} mượn ${m.loans}, trả ${m.returns}`).join('. ')}>
      {[0, 1, 2, 3, 4].map(n => <g key={n}>
        <text x="22" y={y(n * step) + 4} textAnchor="end">{n * step}</text>
        <line x1="32" x2="336" y1={y(n * step)} y2={y(n * step)} stroke="#eee7de" />
      </g>)}
      {['loans', 'returns'].map((key, index) => <g key={key} fill={index ? '#efa125' : '#824738'}>
        <polyline fill="none" stroke={index ? '#efa125' : '#824738'} strokeWidth="2"
          points={months.map((m, i) => x(i) + ',' + y(m[key])).join(' ')} />
        {months.map((m, i) => <circle key={m.month} cx={x(i)} cy={y(m[key])} r="3.2">
          <title>{m.month} · {m.loans} lượt mượn · {m.returns} lượt trả</title>
        </circle>)}
      </g>)}
      {months.map((m, i) => i % Math.ceil(months.length / 12) === 0 &&
        <text key={m.month} textAnchor="middle" x={x(i)} y="170">
          {months.length > 12 ? m.month.slice(5) + '/' + m.month.slice(2, 4) : 'T' + Number(m.month.slice(5))}
        </text>)}
    </svg>
  </section>
}

export default function StatisticsPage() {
  const { user } = useAuth()
  const today = toInputDate()
  const [period, setPeriod] = useState({ start: today.slice(0, 4) + '-01-01', end: today })
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const valid = period.start >= '1000-01-01' && period.start <= period.end && period.end <= today
  useEffect(() => {
    let current = true
    setData(null)
    setError('')
    const controller = new AbortController()
    if (valid) statsService.getOverview(period, controller.signal)
      .then(result => { if (current) setData(result) })
      .catch(err => { if (current) setError(err.message) })
    return () => {
      current = false
      controller.abort()
    }
  }, [period, valid, user.id, user.role])

  const admin = user.role === 'admin'
  const o = data?.operations
  const accounts = admin ? data?.accounts : null
  const overdue = usePagination(o?.overdueRecords || [], [user.id])
  const months = o && valid ? monthsInRange(period.start, period.end, o) : []
  const stock = o?.copyBreakdown
  const metrics = o ? [
    ['Phiếu chờ duyệt', o.pendingCount, Clock, 'gold'],
    ['Đang cho mượn', o.borrowingCount, BookBookmark, 'blue'],
    ['Phiếu quá hạn', o.overdueCount, Warning, 'red'],
    ['Đã trả trong kỳ', months.reduce((sum, m) => sum + m.returns, 0), CheckCircle, 'green'],
  ] : []
  const overview = accounts ? [
    ['Tổng đầu sách', o.totalBooks, BookOpen, 'brown'],
    ['Tổng bản sách', stock.total, Books, 'gold'],
    ['Bạn đọc', accounts.byRole.member, Users, 'green'],
    ['Thủ thư', accounts.byRole.librarian, User, 'blue'],
    metrics[2],
  ] : []
  const details = accounts ? [metrics[0], ['Chờ nhận', stock.reserved, Hourglass, 'blue'], metrics[1], metrics[3],
    ['Sách hư hỏng', stock.damaged, WarningCircle, 'gold'], ['Sách bị mất', stock.lost, XCircle, 'red']] : metrics
  const renderMetric = ([label, value, icon, tone]) => <Metric key={label} {...{ label, value, icon, tone }} />
  const overdueTable = <div>
    <ReportTable title="Phiếu quá hạn cần xử lý" columns={['Bạn đọc', 'Đầu sách', 'Hạn trả', 'Quá hạn']}
      action={<Link to="/librarian/borrows" aria-label="Mở danh sách phiếu"><ArrowRight size={17} /></Link>}
      rows={overdue.items.map(r => [r.id, <span title={r.user_email}>{r.user_name}</span>,
        <Link to={`/books/${r.book_id}`} title={r.copy_barcode}>{r.book_title}</Link>, formatDate(r.due_date),
        <span className="report-tag red">{r.daysLate} ngày</span>])} />
    <Pagination list={overdue} label="phiếu quá hạn" />
  </div>

  return <div className="report">
    <header className="report-header">
      <div><h1>{admin ? 'Tổng quan hệ thống' : 'Tổng quan nghiệp vụ'}</h1>
        {o && <small>Cập nhật lúc {formatDateTime(o.updatedAt)}</small>}</div>
      <div className="report-dates">
        {['start', 'end'].map(key => <label key={key}>{key === 'start' ? 'Từ ngày' : 'Đến ngày'}
          <input type="date" max={today} min="1000-01-01" value={period[key]}
            onChange={e => setPeriod({ ...period, [key]: e.target.value })} />
        </label>)}
      </div>
    </header>
    {!valid ? <p role="alert">Chọn khoảng ngày hợp lệ đến hôm nay.</p>
      : error ? <ErrorState message={error} onRetry={() => setPeriod({ ...period })} />
      : !o ? <TableSkeleton rows={6} /> : <>
        {accounts && <div className="report-grid report-main">{overview.map(renderMetric)}</div>}
        <div className={'report-grid ' + (admin ? 'report-secondary' : 'report-main')}>{details.map(renderMetric)}</div>
        <div className="report-panels">
          {admin ? <Activity months={months} /> : <Distribution title="Tình trạng sách trong kho" total={stock.total}
            items={stockTypes.map(([key, name, color]) => ({ name, count: stock[key], color }))} />}
          <Distribution title="Bản sách theo thể loại" total={stock.total} bars={!admin}
            items={o.categoryDistribution.map((c, i) => ({ ...c, count: c.copyCount, color: colors[i % colors.length] }))} />
          {!admin && overdueTable}
          <ReportTable title="Top 5 sách được mượn trong kỳ" columns={['#', 'Đầu sách', 'Lượt mượn']}
            rows={o.topBooks.map((b, i) => [b.id, i + 1, <Link to={`/books/${b.id}`}>{b.title}</Link>, b.count])} />
          {!admin && <>
            <ReportTable title="Lượt mượn mới nhất trong kỳ" columns={['Bạn đọc', 'Đầu sách', 'Ngày mượn', 'Hạn trả']}
              rows={o.recentLoans.map(r => [r.id, r.reader, r.title, formatDate(r.eventDate), formatDate(r.dueDate)])} />
            <ReportTable title="Lượt trả mới nhất trong kỳ" columns={['Bạn đọc', 'Đầu sách', 'Ngày trả', 'Tình trạng']}
              rows={o.recentReturns.map(r => [r.id, r.reader, r.title, formatDate(r.eventDate),
                r.eventDate > r.dueDate ? <span className="report-tag red">Trễ hạn</span> : <span className="report-tag green">Đúng hạn</span>])} />
          </>}
        </div>
        {accounts && <>
          <div className="report-accounts">
            <section className="report-panel">
              <h2>Quản lý tài khoản</h2>
              <div className="report-grid">
                <Metric label="Tổng tài khoản" value={accounts.totalUsers} icon={Users} tone="brown"
                  note={`${accounts.activeUsers} hoạt động · ${accounts.lockedUsers} bị khóa`} />
                <Metric label="Mới trong 30 ngày" value={accounts.newLast30Days} icon={UserPlus} tone="gold" />
              </div>
              <div className="report-roles">{Object.entries(accounts.byRole).map(([role, count]) =>
                <span className={'report-tag ' + role} key={role}>{ROLE_META[role].label} · {count}</span>)}</div>
            </section>
            <ReportTable title="Tài khoản mới nhất" columns={['Họ tên', 'Email', 'Vai trò', 'Trạng thái', 'Ngày tạo']}
              action={<Link to="/admin/users">Quản lý tài khoản →</Link>}
              rows={accounts.recentUsers.map(u => [u.id, u.full_name, u.email,
                <span className={'report-tag ' + u.role}>{ROLE_META[u.role]?.label}</span>,
                u.status === 'active' ? 'Hoạt động' : 'Đã khóa', formatDate(u.created_at)])} />
          </div>
        </>}
      </>}
  </div>
}
