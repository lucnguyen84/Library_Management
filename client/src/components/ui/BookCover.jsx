import React, { useState } from 'react'

const COVER_PALETTE = [
  '#5C3D2E',
  '#3D4F43',
  '#2F4858',
  '#6B3E26',
  '#4A4063',
  '#7A4928',
  '#2E4F4F',
]

function pickColor(seed = '') {
  let sum = 0
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i)
  }
  return COVER_PALETTE[sum % COVER_PALETTE.length]
}

export default function BookCover({ book, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false)
  const showImage = Boolean(book?.cover_url) && !imgFailed
  const bg = pickColor(book?.title || String(book?.id || ''))

  return (
    <div className={`book-cover ${size === 'sm' ? 'book-cover--sm' : ''}`.trim()}>
      {showImage ? (
        <img
          src={book.cover_url}
          alt={`Bìa sách ${book.title}`}
          className="book-cover__img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="book-cover__fallback" style={{ '--cover-bg': bg }}>
          <span className="book-cover__fallback-cat">{book?.category_name || 'Thư viện'}</span>
          <span className="book-cover__fallback-title">{book?.title || 'Đầu sách'}</span>
          <span className="book-cover__fallback-author">{book?.author_name || ''}</span>
        </div>
      )}
    </div>
  )
}
