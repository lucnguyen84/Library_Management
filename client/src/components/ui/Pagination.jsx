import React, { useState } from 'react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'

export function usePagination(items, filters = [], pageSize = 5) {
  const filterKey = JSON.stringify(filters)
  const [selection, setSelection] = useState({ filterKey, page: 1 })
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const page = selection.filterKey === filterKey ? Math.min(selection.page, pageCount) : 1
  if (selection.page !== page || selection.filterKey !== filterKey) {
    setSelection({ filterKey, page })
  }
  const start = (page - 1) * pageSize
  const end = Math.min(start + pageSize, items.length)
  return {
    items: items.slice(start, end), start: start + 1, end, total: items.length, page, pageCount,
    goTo: next => setSelection({ filterKey, page: next }),
  }
}

export default function Pagination({ list, label }) {
  const { page, pageCount, goTo } = list
  if (pageCount < 2) return null
  const numbers = [...new Set([1, page - 1, page, page + 1, pageCount])]
    .filter(n => n >= 1 && n <= pageCount).sort((a, b) => a - b)
  return (
    <nav className="pagination" aria-label={`Phân trang ${label}`}>
      <div className="pagination__controls">
        <button type="button" aria-label="Trang trước" disabled={page === 1} onClick={() => goTo(page - 1)}>
          <CaretLeft aria-hidden="true" />
        </button>
        {numbers.map((number, index) => (
          <React.Fragment key={number}>
            {number - numbers[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <button type="button" aria-label={`Trang ${number}`}
              aria-current={number === page ? 'page' : undefined} onClick={() => goTo(number)}>
              {number}
            </button>
          </React.Fragment>
        ))}
        <button type="button" aria-label="Trang sau" disabled={page === pageCount} onClick={() => goTo(page + 1)}>
          <CaretRight aria-hidden="true" />
        </button>
      </div>
      <span className="text-sm text-muted" aria-live="polite">
        {list.start}–{list.end} trong {list.total}
      </span>
    </nav>
  )
}
