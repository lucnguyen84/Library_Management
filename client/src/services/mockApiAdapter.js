import { ApiError } from './apiClient'
import { isBorrowOverdue, toInputDate } from '../utils/formatters'

const DB_STORAGE_KEY = 'library_management_mock_db_v2'

function daysAgoIso(days) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

function daysOffsetDate(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return toInputDate(d)
}

function createInitialDb() {
  return {
    nextId: {
      users: 7,
      categories: 6,
      authors: 8,
      books: 9,
      book_copies: 20,
      borrow_records: 8,
      reviews: 6,
    },
    users: [
      {
        id: 1,
        full_name: 'Phạm Quốc Bảo',
        email: 'admin@library.local',
        password_plain_demo: 'Admin123!',
        phone: '0901 234 567',
        role: 'admin',
        status: 'active',
        created_at: daysAgoIso(90),
        updated_at: daysAgoIso(5),
      },
      {
        id: 2,
        full_name: 'Lê Thu Hà',
        email: 'librarian@library.local',
        password_plain_demo: 'Librarian123!',
        phone: '0912 345 678',
        role: 'librarian',
        status: 'active',
        created_at: daysAgoIso(75),
        updated_at: daysAgoIso(3),
      },
      {
        id: 3,
        full_name: 'Nguyễn Minh Anh',
        email: 'member@library.local',
        password_plain_demo: 'Member123!',
        phone: '0987 654 321',
        role: 'member',
        status: 'active',
        created_at: daysAgoIso(40),
        updated_at: daysAgoIso(2),
      },
      {
        id: 4,
        full_name: 'Trần Hoàng Nam',
        email: 'member2@library.local',
        password_plain_demo: 'Member123!',
        phone: '0933 221 100',
        role: 'member',
        status: 'active',
        created_at: daysAgoIso(25),
        updated_at: daysAgoIso(1),
      },
      {
        id: 5,
        full_name: 'Bạn đọc mẫu (Đã khóa)',
        email: 'reader@demo.invalid',
        password_plain_demo: 'Locked123!',
        phone: '0900 000 000',
        role: 'member',
        status: 'locked',
        created_at: daysAgoIso(60),
        updated_at: daysAgoIso(30),
      },
      {
        id: 6,
        full_name: 'Lê Minh Khôi',
        email: 'khoi@library.local',
        password_plain_demo: 'Member123!',
        phone: '0977 889 900',
        role: 'member',
        status: 'active',
        created_at: daysAgoIso(10),
        updated_at: daysAgoIso(1),
      },
    ],
    categories: [
      { id: 1, name: 'Văn học', description: 'Tiểu thuyết, truyện ngắn, văn học Việt Nam và thế giới.' },
      { id: 2, name: 'Khoa học', description: 'Vật lý, thiên văn, sinh học và khoa học thường thức.' },
      { id: 3, name: 'Công nghệ', description: 'Kỹ thuật phần mềm, thuật toán và khoa học máy tính.' },
      { id: 4, name: 'Lịch sử', description: 'Lịch sử Việt Nam, văn minh nhân loại và khảo cứu.' },
      { id: 5, name: 'Kinh tế & Kỹ năng', description: 'Tư duy hệ thống, quản trị và kinh tế học hành vi.' },
    ],
    authors: [
      { id: 1, name: 'Tô Hoài', bio: 'Nhà văn lớn của văn học hiện đại Việt Nam, tác giả Dế Mèn phiêu lưu ký.' },
      { id: 2, name: 'Stephen Hawking', bio: 'Nhà vật lý lý thuyết và vũ trụ học người Anh, tác giả Lược sử thời gian.' },
      { id: 3, name: 'Nguyễn Nhật Ánh', bio: 'Nhà văn Việt Nam nổi tiếng với các tác phẩm dành cho tuổi thơ và thanh thiếu niên.' },
      { id: 4, name: 'Robert C. Martin', bio: 'Kỹ sư phần mềm và tác giả các cuốn sách kinh điển về mã nguồn sạch và kiến trúc.' },
      { id: 5, name: 'Yuval Noah Harari', bio: 'Nhà sử học và giáo sư Đại học Hebrew, tác giả bộ sách Sapiens.' },
      { id: 6, name: 'Daniel Kahneman', bio: 'Nhà tâm lý học đoạt giải Nobel Kinh tế năm 2002 về khoa học ra quyết định.' },
      { id: 7, name: 'Nam Cao', bio: 'Nhà văn hiện thực xuất sắc của văn học Việt Nam giai đoạn 1930–1945.' },
    ],
    books: [
      {
        id: 1,
        title: 'Dế Mèn phiêu lưu ký',
        isbn: '978-604-2-11201-7',
        author_id: 1,
        category_id: 1,
        publisher: 'NXB Kim Đồng',
        publish_year: 2020,
        description:
          'Tác phẩm văn học thiếu nhi kinh điển kể về hành trình trưởng thành, những bài học đường đời và khát vọng hòa bình của chú Dế Mèn qua thế giới loài vật sống động.',
        cover_url: '',
        created_at: daysAgoIso(60),
        updated_at: daysAgoIso(10),
      },
      {
        id: 2,
        title: 'Lược sử thời gian',
        isbn: '978-604-1-15420-3',
        author_id: 2,
        category_id: 2,
        publisher: 'NXB Trẻ',
        publish_year: 2019,
        description:
          'Cuốn sách khoa học phổ thông nổi tiếng giải thích các khái niệm về Big Bang, lỗ đen, không-thời gian và bản chất của vũ trụ bằng ngôn ngữ dễ tiếp cận.',
        cover_url: '',
        created_at: daysAgoIso(55),
        updated_at: daysAgoIso(8),
      },
      {
        id: 3,
        title: 'Cho tôi xin một vé đi tuổi thơ',
        isbn: '978-604-1-09872-1',
        author_id: 3,
        category_id: 1,
        publisher: 'NXB Trẻ',
        publish_year: 2018,
        description:
          'Những trang viết trong trẻo, dí dỏm đưa người đọc trở về thế giới tuổi thơ đầy trí tưởng tượng của cu Mùi và những người bạn nhỏ.',
        cover_url: '',
        created_at: daysAgoIso(50),
        updated_at: daysAgoIso(7),
      },
      {
        id: 4,
        title: 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi',
        isbn: '978-0-13-235088-4',
        author_id: 4,
        category_id: 3,
        publisher: 'Prentice Hall / NXB Dân Trí',
        publish_year: 2021,
        description:
          'Hệ thống nguyên tắc, ví dụ thực tế và kỹ thuật tái cấu trúc giúp viết mã nguồn dễ đọc, dễ kiểm thử và bền vững khi làm việc theo nhóm.',
        cover_url: '',
        created_at: daysAgoIso(45),
        updated_at: daysAgoIso(5),
      },
      {
        id: 5,
        title: 'Sapiens: Lược sử loài người',
        isbn: '978-604-9-22410-9',
        author_id: 5,
        category_id: 4,
        publisher: 'NXB Tri Thức',
        publish_year: 2021,
        description:
          'Góc nhìn bao quát về lịch sử tiến hóa của loài Homo sapiens từ cuộc Cách mạng Nhận thức, Nông nghiệp đến Khoa học hiện đại.',
        cover_url: '',
        created_at: daysAgoIso(40),
        updated_at: daysAgoIso(4),
      },
      {
        id: 6,
        title: 'Tư duy nhanh và chậm',
        isbn: '978-604-5-89012-4',
        author_id: 6,
        category_id: 5,
        publisher: 'NXB Thế Giới',
        publish_year: 2022,
        description:
          'Khám phá hai hệ thống vận hành của bộ não con người — trực giác nhanh và phân tích chậm — cùng các thiên kiến nhận thức ảnh hưởng đến quyết định hàng ngày.',
        cover_url: '',
        created_at: daysAgoIso(32),
        updated_at: daysAgoIso(3),
      },
      {
        id: 7,
        title: 'Chí Phèo và tuyển tập truyện ngắn',
        isbn: '978-604-0-25891-0',
        author_id: 7,
        category_id: 1,
        publisher: 'NXB Văn Học',
        publish_year: 2017,
        description:
          'Tuyển tập những truyện ngắn hiện thực sâu sắc nhất của Nam Cao phản ánh thân phận con người và bi kịch bị tha hóa trước năm 1945.',
        cover_url: '',
        created_at: daysAgoIso(20),
        updated_at: daysAgoIso(2),
      },
      {
        id: 8,
        title: 'Clean Architecture — Kiến trúc phần mềm sạch',
        isbn: '978-0-13-449416-6',
        author_id: 4,
        category_id: 3,
        publisher: 'Pearson / NXB Công Thương',
        publish_year: 2023,
        description:
          'Hướng dẫn tổ chức ranh giới mô-đun, nguyên lý SOLID và tách biệt nghiệp vụ khỏi cơ sở dữ liệu cũng như giao diện người dùng.',
        cover_url: '',
        created_at: daysAgoIso(12),
        updated_at: daysAgoIso(1),
      },
    ],
    book_copies: [
      { id: 1, book_id: 1, barcode: 'VH-001', status: 'available', condition_note: 'Bìa còn mới, đầy đủ trang', created_at: daysAgoIso(60) },
      { id: 2, book_id: 1, barcode: 'VH-002', status: 'available', condition_note: 'Bản tái bản 2020', created_at: daysAgoIso(60) },
      { id: 3, book_id: 2, barcode: 'KH-001', status: 'borrowed', condition_note: 'Đang cho mượn tại quầy', created_at: daysAgoIso(55) },
      { id: 4, book_id: 2, barcode: 'KH-002', status: 'available', condition_note: 'Tình trạng tốt', created_at: daysAgoIso(55) },
      { id: 5, book_id: 3, barcode: 'VH-003', status: 'available', condition_note: 'Sách mới nhập', created_at: daysAgoIso(50) },
      { id: 6, book_id: 3, barcode: 'VH-004', status: 'damaged', condition_note: 'Rách nhẹ gáy sách, chờ đóng lại', created_at: daysAgoIso(50) },
      { id: 7, book_id: 4, barcode: 'CN-001', status: 'borrowed', condition_note: 'Đang cho bạn đọc mượn', created_at: daysAgoIso(45) },
      { id: 8, book_id: 4, barcode: 'CN-002', status: 'available', condition_note: 'Tình trạng tốt', created_at: daysAgoIso(45) },
      { id: 9, book_id: 4, barcode: 'CN-003', status: 'available', condition_note: 'Bản bìa mềm', created_at: daysAgoIso(40) },
      { id: 10, book_id: 5, barcode: 'LS-001', status: 'available', condition_note: 'Bìa cứng, nguyên vẹn', created_at: daysAgoIso(40) },
      { id: 11, book_id: 5, barcode: 'LS-002', status: 'available', condition_note: 'Tình trạng tốt', created_at: daysAgoIso(35) },
      { id: 12, book_id: 6, barcode: 'KT-001', status: 'available', condition_note: 'Bản in 2022', created_at: daysAgoIso(32) },
      { id: 13, book_id: 6, barcode: 'KT-002', status: 'lost', condition_note: 'Bạn đọc báo mất kỳ trước', created_at: daysAgoIso(30) },
      { id: 14, book_id: 7, barcode: 'VH-005', status: 'available', condition_note: 'Tình trạng tốt', created_at: daysAgoIso(20) },
      { id: 15, book_id: 8, barcode: 'CN-004', status: 'available', condition_note: 'Sách mới nhập kho', created_at: daysAgoIso(12) },
    ],
    borrow_records: [
      {
        id: 1,
        user_id: 3,
        book_id: 1,
        copy_id: 1,
        status: 'returned',
        request_date: daysAgoIso(14),
        approved_date: daysAgoIso(13),
        due_date: daysOffsetDate(-2),
        return_date: daysAgoIso(4),
        reject_reason: null,
        processed_by: 2,
      },
      {
        id: 2,
        user_id: 3,
        book_id: 2,
        copy_id: 3,
        status: 'borrowing',
        request_date: daysAgoIso(6),
        approved_date: daysAgoIso(5),
        due_date: daysOffsetDate(9),
        return_date: null,
        reject_reason: null,
        processed_by: 2,
      },
      {
        id: 3,
        user_id: 3,
        book_id: 5,
        copy_id: null,
        status: 'pending',
        request_date: daysAgoIso(1),
        approved_date: null,
        due_date: null,
        return_date: null,
        reject_reason: null,
        processed_by: null,
      },
      {
        id: 4,
        user_id: 4,
        book_id: 4,
        copy_id: 7,
        status: 'borrowing',
        request_date: daysAgoIso(20),
        approved_date: daysAgoIso(19),
        due_date: daysOffsetDate(-4),
        return_date: null,
        reject_reason: null,
        processed_by: 2,
      },
      {
        id: 5,
        user_id: 4,
        book_id: 6,
        copy_id: null,
        status: 'rejected',
        request_date: daysAgoIso(3),
        approved_date: null,
        due_date: null,
        return_date: null,
        reject_reason: 'Bạn đọc đang có sách quá hạn chưa hoàn trả tại quầy.',
        processed_by: 2,
      },
      {
        id: 6,
        user_id: 5,
        book_id: 1,
        copy_id: 1,
        status: 'returned',
        request_date: daysAgoIso(35),
        approved_date: daysAgoIso(34),
        due_date: daysOffsetDate(-20),
        return_date: daysAgoIso(21),
        reject_reason: null,
        processed_by: 2,
      },
      {
        id: 7,
        user_id: 6,
        book_id: 8,
        copy_id: null,
        status: 'pending',
        request_date: daysAgoIso(0),
        approved_date: null,
        due_date: null,
        return_date: null,
        reject_reason: null,
        processed_by: null,
      },
    ],
    reviews: [
      {
        id: 1,
        user_id: 5,
        book_id: 1,
        rating: 5,
        comment: 'Câu chuyện dễ đọc và giàu hình ảnh, rất phù hợp cho mọi lứa tuổi.',
        status: 'visible',
        moderated_by: null,
        moderation_reason: null,
        created_at: daysAgoIso(20),
        updated_at: daysAgoIso(20),
      },
      {
        id: 2,
        user_id: 3,
        book_id: 1,
        rating: 5,
        comment: 'Bản in của NXB Kim Đồng rõ nét, đọc lại vẫn thấy nhiều bài học ý nghĩa.',
        status: 'visible',
        moderated_by: null,
        moderation_reason: null,
        created_at: daysAgoIso(3),
        updated_at: daysAgoIso(3),
      },
      {
        id: 3,
        user_id: 4,
        book_id: 2,
        rating: 4,
        comment: 'Giải thích về lỗ đen và thời gian khá cuốn hút, có vài chương cần đọc chậm.',
        status: 'visible',
        moderated_by: null,
        moderation_reason: null,
        created_at: daysAgoIso(18),
        updated_at: daysAgoIso(18),
      },
      {
        id: 4,
        user_id: 4,
        book_id: 5,
        rating: 2,
        comment: 'Bình luận thử nghiệm không liên quan nội dung sách.',
        status: 'hidden',
        moderated_by: 2,
        moderation_reason: 'Nội dung không liên quan đến đầu sách.',
        created_at: daysAgoIso(15),
        updated_at: daysAgoIso(14),
      },
    ],
  }
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY)
    if (!raw) {
      const fresh = createInitialDb()
      saveDb(fresh)
      return fresh
    }
    return JSON.parse(raw)
  } catch {
    const fresh = createInitialDb()
    saveDb(fresh)
    return fresh
  }
}

function saveDb(db) {
  localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db))
}

export function resetMockDatabase() {
  const fresh = createInitialDb()
  saveDb(fresh)
  return fresh
}

function sanitizeUser(u) {
  if (!u) return null
  const { password_plain_demo, ...safe } = u
  return safe
}

function getCurrentUser(db, token) {
  if (!token) return null
  const match = String(token).match(/^mock-token-(\d+)$/)
  if (!match) return null
  const id = Number(match[1])
  return db.users.find((u) => u.id === id) || null
}

function requireAuth(db, token) {
  const user = getCurrentUser(db, token)
  if (!user) throw new ApiError('Vui lòng đăng nhập để tiếp tục.', 401)
  if (user.status !== 'active') throw new ApiError('Tài khoản của bạn đã bị khóa.', 403)
  return user
}

function requireRoles(user, roles) {
  if (!roles.includes(user.role)) {
    throw new ApiError('Bạn không có quyền thực hiện thao tác này.', 403)
  }
}

function enrichBook(db, book) {
  const author = db.authors.find((a) => a.id === book.author_id)
  const category = db.categories.find((c) => c.id === book.category_id)
  const copies = db.book_copies.filter((c) => c.book_id === book.id)
  const availableCopies = copies.filter((c) => c.status === 'available').length
  const visibleReviews = db.reviews.filter((r) => r.book_id === book.id && r.status === 'visible')
  const avgRating =
    visibleReviews.length > 0
      ? Number((visibleReviews.reduce((acc, r) => acc + r.rating, 0) / visibleReviews.length).toFixed(1))
      : 0

  return {
    ...book,
    author_name: author?.name || 'Không rõ tác giả',
    author_bio: author?.bio || '',
    category_name: category?.name || 'Chưa phân loại',
    total_copies: copies.length,
    available_copies: availableCopies,
    borrowed_copies: copies.filter((c) => c.status === 'borrowed').length,
    avg_rating: avgRating,
    review_count: visibleReviews.length,
  }
}

function enrichBorrow(db, record) {
  const user = db.users.find((u) => u.id === record.user_id)
  const book = db.books.find((b) => b.id === record.book_id)
  const author = book ? db.authors.find((a) => a.id === book.author_id) : null
  const copy = record.copy_id ? db.book_copies.find((c) => c.id === record.copy_id) : null
  const processor = record.processed_by ? db.users.find((u) => u.id === record.processed_by) : null

  return {
    ...record,
    user_name: user?.full_name || 'Người dùng',
    user_email: user?.email || '',
    book_title: book?.title || 'Đầu sách',
    book_author: author?.name || '',
    book_cover_url: book?.cover_url || '',
    copy_barcode: copy?.barcode || null,
    copy_status: copy?.status || null,
    processed_by_name: processor?.full_name || null,
    is_overdue: isBorrowOverdue(record),
  }
}

function enrichReview(db, review) {
  const user = db.users.find((u) => u.id === review.user_id)
  const book = db.books.find((b) => b.id === review.book_id)
  const moderator = review.moderated_by ? db.users.find((u) => u.id === review.moderated_by) : null
  return {
    ...review,
    user_name: user?.full_name || 'Bạn đọc',
    book_title: book?.title || 'Đầu sách',
    moderated_by_name: moderator?.full_name || null,
  }
}

function delay(ms = 180) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function handleMockRequest({ method, path, body, token }) {
  await delay(140)
  const db = loadDb()
  const url = new URL(path, 'http://mock.local')
  const pathname = url.pathname
  const qs = url.searchParams

  // ---------- AUTH ----------
  if (method === 'POST' && pathname === '/auth/register') {
    const { full_name, email, password, phone } = body || {}
    if (!full_name?.trim() || !email?.trim() || !password || password.length < 6) {
      throw new ApiError('Vui lòng nhập đầy đủ họ tên, email hợp lệ và mật khẩu từ 6 ký tự.', 400)
    }
    const normalizedEmail = email.trim().toLowerCase()
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiError('Email này đã được đăng ký trong hệ thống.', 409)
    }
    const now = new Date().toISOString()
    const newUser = {
      id: db.nextId.users++,
      full_name: full_name.trim(),
      email: normalizedEmail,
      password_plain_demo: password,
      phone: phone?.trim() || '',
      role: 'member', // Đăng ký luôn tạo tài khoản bạn đọc
      status: 'active',
      created_at: now,
      updated_at: now,
    }
    db.users.push(newUser)
    saveDb(db)
    return {
      token: `mock-token-${newUser.id}`,
      user: sanitizeUser(newUser),
    }
  }

  if (method === 'POST' && pathname === '/auth/login') {
    const { email, password } = body || {}
    const normalizedEmail = (email || '').trim().toLowerCase()
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail)
    if (!user || user.password_plain_demo !== password) {
      throw new ApiError('Email hoặc mật khẩu không chính xác.', 401)
    }
    if (user.status !== 'active') {
      throw new ApiError('Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.', 403)
    }
    return {
      token: `mock-token-${user.id}`,
      user: sanitizeUser(user),
    }
  }

  if (method === 'POST' && pathname === '/auth/google') {
    const credential = typeof body?.credential === 'string' ? body.credential.trim() : ''
    if (!credential) {
      throw new ApiError('Thiếu mã xác thực từ Google.', 400)
    }
    const demoGoogleEmail = 'google.reader@library.local'
    let user = db.users.find((u) => u.email.toLowerCase() === demoGoogleEmail)
    if (!user) {
      const now = new Date().toISOString()
      user = {
        id: db.nextId.users++,
        full_name: 'Bạn đọc Google',
        email: demoGoogleEmail,
        password_plain_demo: 'google-oauth-demo',
        phone: '',
        role: 'member',
        status: 'active',
        created_at: now,
        updated_at: now,
      }
      db.users.push(user)
      saveDb(db)
    }
    if (user.status !== 'active') {
      throw new ApiError('Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.', 403)
    }
    return {
      token: `mock-token-${user.id}`,
      user: sanitizeUser(user),
    }
  }

  if (method === 'POST' && pathname === '/auth/logout') {
    return { ok: true }
  }

  if (method === 'GET' && pathname === '/auth/me') {
    const user = requireAuth(db, token)
    return { user: sanitizeUser(user) }
  }

  if (method === 'PATCH' && pathname === '/auth/profile') {
    const user = requireAuth(db, token)
    const { full_name, phone } = body || {}
    if (!full_name?.trim()) {
      throw new ApiError('Họ tên không được để trống.', 400)
    }
    user.full_name = full_name.trim()
    user.phone = phone?.trim() || ''
    user.updated_at = new Date().toISOString()
    saveDb(db)
    return { user: sanitizeUser(user) }
  }

  if (method === 'PATCH' && pathname === '/auth/password') {
    const user = requireAuth(db, token)
    const { current_password, new_password } = body || {}
    if (user.password_plain_demo !== current_password) {
      throw new ApiError('Mật khẩu hiện tại không đúng.', 400)
    }
    if (!new_password || new_password.length < 6) {
      throw new ApiError('Mật khẩu mới phải có ít nhất 6 ký tự.', 400)
    }
    user.password_plain_demo = new_password
    user.updated_at = new Date().toISOString()
    saveDb(db)
    return { ok: true, message: 'Đổi mật khẩu thành công.' }
  }

  // ---------- CATEGORIES ----------
  if (method === 'GET' && pathname === '/categories') {
    return {
      items: db.categories.map((c) => ({
        ...c,
        book_count: db.books.filter((b) => b.category_id === c.id).length,
      })),
    }
  }

  if (method === 'POST' && pathname === '/categories') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const { name, description } = body || {}
    if (!name?.trim()) throw new ApiError('Vui lòng nhập tên thể loại.', 400)
    if (db.categories.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())) {
      throw new ApiError('Tên thể loại đã tồn tại.', 409)
    }
    const created = {
      id: db.nextId.categories++,
      name: name.trim(),
      description: description?.trim() || '',
    }
    db.categories.push(created)
    saveDb(db)
    return { item: created }
  }

  const categoryMatch = pathname.match(/^\/categories\/(\d+)$/)
  if (categoryMatch) {
    const catId = Number(categoryMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const idx = db.categories.findIndex((c) => c.id === catId)
    if (idx === -1) throw new ApiError('Không tìm thấy thể loại.', 404)

    if (method === 'PUT') {
      const { name, description } = body || {}
      if (!name?.trim()) throw new ApiError('Vui lòng nhập tên thể loại.', 400)
      if (db.categories.some((c) => c.id !== catId && c.name.toLowerCase() === name.trim().toLowerCase())) {
        throw new ApiError('Tên thể loại đã tồn tại.', 409)
      }
      db.categories[idx] = { ...db.categories[idx], name: name.trim(), description: description?.trim() || '' }
      saveDb(db)
      return { item: db.categories[idx] }
    }

    if (method === 'DELETE') {
      if (db.books.some((b) => b.category_id === catId)) {
        throw new ApiError('Không thể xóa thể loại đang được gán cho đầu sách.', 409)
      }
      db.categories.splice(idx, 1)
      saveDb(db)
      return { ok: true }
    }
  }

  // ---------- AUTHORS ----------
  if (method === 'GET' && pathname === '/authors') {
    return {
      items: db.authors.map((a) => ({
        ...a,
        book_count: db.books.filter((b) => b.author_id === a.id).length,
      })),
    }
  }

  if (method === 'POST' && pathname === '/authors') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const { name, bio } = body || {}
    if (!name?.trim()) throw new ApiError('Vui lòng nhập tên tác giả.', 400)
    const created = {
      id: db.nextId.authors++,
      name: name.trim(),
      bio: bio?.trim() || '',
    }
    db.authors.push(created)
    saveDb(db)
    return { item: created }
  }

  const authorMatch = pathname.match(/^\/authors\/(\d+)$/)
  if (authorMatch) {
    const authorId = Number(authorMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const idx = db.authors.findIndex((a) => a.id === authorId)
    if (idx === -1) throw new ApiError('Không tìm thấy tác giả.', 404)

    if (method === 'PUT') {
      const { name, bio } = body || {}
      if (!name?.trim()) throw new ApiError('Vui lòng nhập tên tác giả.', 400)
      db.authors[idx] = { ...db.authors[idx], name: name.trim(), bio: bio?.trim() || '' }
      saveDb(db)
      return { item: db.authors[idx] }
    }

    if (method === 'DELETE') {
      if (db.books.some((b) => b.author_id === authorId)) {
        throw new ApiError('Không thể xóa tác giả đang có đầu sách trong kho.', 409)
      }
      db.authors.splice(idx, 1)
      saveDb(db)
      return { ok: true }
    }
  }

  // ---------- BOOKS ----------
  if (method === 'GET' && pathname === '/books') {
    const search = (qs.get('search') || '').trim().toLowerCase()
    const categoryId = qs.get('category_id')
    const availability = qs.get('availability') // 'available' | 'out' | ''
    const sort = qs.get('sort') || 'newest'

    let list = db.books.map((b) => enrichBook(db, b))

    if (search) {
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.author_name.toLowerCase().includes(search) ||
          (b.isbn || '').toLowerCase().includes(search)
      )
    }
    if (categoryId) {
      list = list.filter((b) => String(b.category_id) === String(categoryId))
    }
    if (availability === 'available') {
      list = list.filter((b) => b.available_copies > 0)
    } else if (availability === 'out') {
      list = list.filter((b) => b.available_copies === 0)
    }

    switch (sort) {
      case 'title_asc':
        list.sort((a, b) => a.title.localeCompare(b.title, 'vi'))
        break
      case 'title_desc':
        list.sort((a, b) => b.title.localeCompare(a.title, 'vi'))
        break
      case 'rating_desc':
        list.sort((a, b) => b.avg_rating - a.avg_rating || b.review_count - a.review_count)
        break
      case 'available_desc':
        list.sort((a, b) => b.available_copies - a.available_copies)
        break
      default:
        list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    }

    return { items: list, total: list.length }
  }

  if (method === 'POST' && pathname === '/books') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const { title, isbn, author_id, category_id, publisher, publish_year, description, cover_url } = body || {}
    if (!title?.trim()) throw new ApiError('Vui lòng nhập tên đầu sách.', 400)
    if (!author_id || !db.authors.some((a) => a.id === Number(author_id))) {
      throw new ApiError('Vui lòng chọn tác giả hợp lệ.', 400)
    }
    if (!category_id || !db.categories.some((c) => c.id === Number(category_id))) {
      throw new ApiError('Vui lòng chọn thể loại hợp lệ.', 400)
    }
    if (isbn?.trim() && db.books.some((b) => (b.isbn || '').toLowerCase() === isbn.trim().toLowerCase())) {
      throw new ApiError('Mã ISBN đã tồn tại trong kho.', 409)
    }
    const now = new Date().toISOString()
    const created = {
      id: db.nextId.books++,
      title: title.trim(),
      isbn: isbn?.trim() || null,
      author_id: Number(author_id),
      category_id: Number(category_id),
      publisher: publisher?.trim() || '',
      publish_year: publish_year ? Number(publish_year) : null,
      description: description?.trim() || '',
      cover_url: cover_url?.trim() || '',
      created_at: now,
      updated_at: now,
    }
    db.books.push(created)
    saveDb(db)
    return { item: enrichBook(db, created) }
  }

  const bookDetailMatch = pathname.match(/^\/books\/(\d+)$/)
  if (bookDetailMatch) {
    const bookId = Number(bookDetailMatch[1])
    const idx = db.books.findIndex((b) => b.id === bookId)
    if (idx === -1) throw new ApiError('Không tìm thấy đầu sách này.', 404)

    if (method === 'GET') {
      const currentUser = getCurrentUser(db, token)
      const enriched = enrichBook(db, db.books[idx])
      const copies = db.book_copies.filter((c) => c.book_id === bookId)
      const visibleReviews = db.reviews
        .filter((r) => r.book_id === bookId && r.status === 'visible')
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map((r) => enrichReview(db, r))

      let memberContext = null
      if (currentUser && currentUser.role === 'member') {
        const myLoans = db.borrow_records.filter((r) => r.user_id === currentUser.id)
        const activeLoansCount = myLoans.filter((r) => ['pending', 'borrowing'].includes(r.status)).length
        const hasOverdue = myLoans.some((r) => isBorrowOverdue(r))
        const activeForBook = myLoans.find(
          (r) => r.book_id === bookId && ['pending', 'borrowing'].includes(r.status)
        )
        const hasReturnedBook = myLoans.some((r) => r.book_id === bookId && r.status === 'returned')
        const myReviewRaw = db.reviews.find((r) => r.user_id === currentUser.id && r.book_id === bookId)

        memberContext = {
          activeLoansCount,
          maxActiveLoans: 3,
          hasOverdue,
          activeLoanForBook: activeForBook ? enrichBorrow(db, activeForBook) : null,
          canReview: hasReturnedBook,
          myReview: myReviewRaw ? enrichReview(db, myReviewRaw) : null,
        }
      }

      return {
        item: enriched,
        copies: currentUser && ['librarian', 'admin'].includes(currentUser.role) ? copies : [],
        reviews: visibleReviews,
        memberContext,
      }
    }

    if (method === 'PUT') {
      const user = requireAuth(db, token)
      requireRoles(user, ['librarian'])
      const { title, isbn, author_id, category_id, publisher, publish_year, description, cover_url } = body || {}
      if (!title?.trim()) throw new ApiError('Vui lòng nhập tên đầu sách.', 400)
      if (isbn?.trim() && db.books.some((b) => b.id !== bookId && (b.isbn || '').toLowerCase() === isbn.trim().toLowerCase())) {
        throw new ApiError('Mã ISBN đã thuộc về một đầu sách khác.', 409)
      }
      db.books[idx] = {
        ...db.books[idx],
        title: title.trim(),
        isbn: isbn?.trim() || null,
        author_id: Number(author_id),
        category_id: Number(category_id),
        publisher: publisher?.trim() || '',
        publish_year: publish_year ? Number(publish_year) : null,
        description: description?.trim() || '',
        cover_url: cover_url?.trim() || '',
        updated_at: new Date().toISOString(),
      }
      saveDb(db)
      return { item: enrichBook(db, db.books[idx]) }
    }

    if (method === 'DELETE') {
      const user = requireAuth(db, token)
      requireRoles(user, ['librarian'])
      const hasCopies = db.book_copies.some((c) => c.book_id === bookId)
      const hasBorrows = db.borrow_records.some((r) => r.book_id === bookId)
      if (hasBorrows) {
        throw new ApiError('Không thể xóa đầu sách vì đã phát sinh lịch sử mượn trả.', 409)
      }
      if (hasCopies) {
        throw new ApiError('Không thể xóa đầu sách khi vẫn còn bản sao vật lý trong kho.', 409)
      }
      db.books.splice(idx, 1)
      db.reviews = db.reviews.filter((r) => r.book_id !== bookId)
      saveDb(db)
      return { ok: true }
    }
  }

  // ---------- BOOK COPIES ----------
  if (method === 'GET' && pathname === '/copies') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian', 'admin'])
    const bookIdFilter = qs.get('book_id')
    const statusFilter = qs.get('status')
    let items = db.book_copies.map((c) => {
      const book = db.books.find((b) => b.id === c.book_id)
      return { ...c, book_title: book?.title || 'Đầu sách' }
    })
    if (bookIdFilter) items = items.filter((c) => String(c.book_id) === String(bookIdFilter))
    if (statusFilter) items = items.filter((c) => c.status === statusFilter)
    items.sort((a, b) => b.id - a.id)
    return { items }
  }

  const bookCopiesMatch = pathname.match(/^\/books\/(\d+)\/copies$/)
  if (bookCopiesMatch) {
    const bookId = Number(bookCopiesMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian', 'admin'])
    if (!db.books.some((b) => b.id === bookId)) throw new ApiError('Không tìm thấy đầu sách.', 404)

    if (method === 'GET') {
      return { items: db.book_copies.filter((c) => c.book_id === bookId) }
    }

    if (method === 'POST') {
      requireRoles(user, ['librarian'])
      const { barcode, condition_note } = body || {}
      if (!barcode?.trim()) throw new ApiError('Vui lòng nhập mã vạch bản sao.', 400)
      const normalized = barcode.trim().toUpperCase()
      if (db.book_copies.some((c) => c.barcode.toUpperCase() === normalized)) {
        throw new ApiError(`Mã vạch "${normalized}" đã tồn tại trong kho.`, 409)
      }
      const created = {
        id: db.nextId.book_copies++,
        book_id: bookId,
        barcode: normalized,
        status: 'available',
        condition_note: condition_note?.trim() || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      db.book_copies.push(created)
      saveDb(db)
      return { item: created }
    }
  }

  const copyMatch = pathname.match(/^\/copies\/(\d+)$/)
  if (copyMatch && method === 'PATCH') {
    const copyId = Number(copyMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const copy = db.book_copies.find((c) => c.id === copyId)
    if (!copy) throw new ApiError('Không tìm thấy bản sao.', 404)
    const { status, condition_note } = body || {}
    if (copy.status === 'borrowed' && status && status !== 'borrowed') {
      throw new ApiError('Bản sao đang được cho mượn. Hãy xử lý tại màn hình Nhận trả sách.', 409)
    }
    if (status && !['available', 'damaged', 'lost'].includes(status)) {
      throw new ApiError('Trạng thái bản sao không hợp lệ.', 400)
    }
    if (status) copy.status = status
    if (condition_note !== undefined) copy.condition_note = condition_note.trim()
    copy.updated_at = new Date().toISOString()
    saveDb(db)
    return { item: copy }
  }

  // ---------- BORROWS ----------
  if (method === 'GET' && pathname === '/borrows/me') {
    const user = requireAuth(db, token)
    requireRoles(user, ['member'])
    const statusFilter = qs.get('status')
    let list = db.borrow_records
      .filter((r) => r.user_id === user.id)
      .sort((a, b) => new Date(b.request_date) - new Date(a.request_date))
      .map((r) => enrichBorrow(db, r))

    const activeCount = db.borrow_records.filter(
      (r) => r.user_id === user.id && ['pending', 'borrowing'].includes(r.status)
    ).length
    const overdueCount = db.borrow_records.filter(
      (r) => r.user_id === user.id && isBorrowOverdue(r)
    ).length

    if (statusFilter === 'overdue') {
      list = list.filter((r) => r.is_overdue)
    } else if (statusFilter) {
      list = list.filter((r) => r.status === statusFilter)
    }

    return {
      items: list,
      summary: { activeCount, maxActive: 3, overdueCount },
    }
  }

  if (method === 'POST' && pathname === '/borrows') {
    const user = requireAuth(db, token)
    requireRoles(user, ['member'])
    const { book_id } = body || {}
    const bookId = Number(book_id)
    const book = db.books.find((b) => b.id === bookId)
    if (!book) throw new ApiError('Không tìm thấy đầu sách.', 404)

    const availableCopies = db.book_copies.filter((c) => c.book_id === bookId && c.status === 'available')
    if (availableCopies.length === 0) {
      throw new ApiError('Đầu sách này hiện không còn bản sẵn sàng để mượn.', 409)
    }

    const myLoans = db.borrow_records.filter((r) => r.user_id === user.id)
    if (myLoans.some((r) => isBorrowOverdue(r))) {
      throw new ApiError('Bạn đang có sách quá hạn chưa trả. Vui lòng hoàn trả trước khi mượn thêm.', 409)
    }
    const activeCount = myLoans.filter((r) => ['pending', 'borrowing'].includes(r.status)).length
    if (activeCount >= 3) {
      throw new ApiError('Bạn đã đạt giới hạn tối đa 3 phiếu chờ duyệt và đang mượn cùng lúc.', 409)
    }
    if (myLoans.some((r) => r.book_id === bookId && ['pending', 'borrowing'].includes(r.status))) {
      throw new ApiError('Bạn đã có phiếu chờ duyệt hoặc đang mượn đầu sách này.', 409)
    }

    const created = {
      id: db.nextId.borrow_records++,
      user_id: user.id,
      book_id: bookId,
      copy_id: null,
      status: 'pending',
      request_date: new Date().toISOString(),
      approved_date: null,
      due_date: null,
      return_date: null,
      reject_reason: null,
      processed_by: null,
    }
    db.borrow_records.push(created)
    saveDb(db)
    return { item: enrichBorrow(db, created) }
  }

  const borrowCancelMatch = pathname.match(/^\/borrows\/(\d+)\/cancel$/)
  if (borrowCancelMatch && method === 'PATCH') {
    const id = Number(borrowCancelMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['member'])
    const record = db.borrow_records.find((r) => r.id === id && r.user_id === user.id)
    if (!record) throw new ApiError('Không tìm thấy phiếu mượn của bạn.', 404)
    if (record.status !== 'pending') {
      throw new ApiError('Chỉ có thể hủy phiếu đang ở trạng thái chờ duyệt.', 409)
    }
    record.status = 'cancelled'
    saveDb(db)
    return { item: enrichBorrow(db, record) }
  }

  if (method === 'GET' && pathname === '/borrows') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian', 'admin'])
    const statusFilter = qs.get('status')
    const search = (qs.get('search') || '').trim().toLowerCase()

    let list = db.borrow_records
      .sort((a, b) => new Date(b.request_date) - new Date(a.request_date))
      .map((r) => enrichBorrow(db, r))

    if (statusFilter === 'overdue') {
      list = list.filter((r) => r.is_overdue)
    } else if (statusFilter) {
      list = list.filter((r) => r.status === statusFilter)
    }

    if (search) {
      list = list.filter(
        (r) =>
          r.book_title.toLowerCase().includes(search) ||
          r.user_name.toLowerCase().includes(search) ||
          r.user_email.toLowerCase().includes(search) ||
          (r.copy_barcode || '').toLowerCase().includes(search)
      )
    }
    return { items: list }
  }

  const borrowApproveMatch = pathname.match(/^\/borrows\/(\d+)\/approve$/)
  if (borrowApproveMatch && method === 'PATCH') {
    const id = Number(borrowApproveMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const record = db.borrow_records.find((r) => r.id === id)
    if (!record) throw new ApiError('Không tìm thấy phiếu mượn.', 404)
    if (record.status !== 'pending') {
      throw new ApiError('Chỉ có thể duyệt phiếu đang chờ duyệt.', 409)
    }
    const { copy_id, due_date } = body || {}
    const copy = db.book_copies.find((c) => c.id === Number(copy_id) && c.book_id === record.book_id)
    if (!copy || copy.status !== 'available') {
      throw new ApiError('Bản sao được chọn không tồn tại hoặc không còn sẵn sàng.', 409)
    }
    const today = toInputDate(new Date())
    if (!due_date || due_date < today) {
      throw new ApiError('Hạn trả phải từ hôm nay trở về sau.', 400)
    }

    // Cập nhật nguyên tử phiếu mượn + trạng thái bản sao
    record.status = 'borrowing'
    record.copy_id = copy.id
    record.approved_date = new Date().toISOString()
    record.due_date = due_date
    record.processed_by = user.id
    copy.status = 'borrowed'
    copy.updated_at = new Date().toISOString()
    saveDb(db)
    return { item: enrichBorrow(db, record) }
  }

  const borrowRejectMatch = pathname.match(/^\/borrows\/(\d+)\/reject$/)
  if (borrowRejectMatch && method === 'PATCH') {
    const id = Number(borrowRejectMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const record = db.borrow_records.find((r) => r.id === id)
    if (!record) throw new ApiError('Không tìm thấy phiếu mượn.', 404)
    if (record.status !== 'pending') {
      throw new ApiError('Chỉ có thể từ chối phiếu đang chờ duyệt.', 409)
    }
    const { reject_reason } = body || {}
    if (!reject_reason?.trim()) {
      throw new ApiError('Vui lòng nhập lý do từ chối.', 400)
    }
    record.status = 'rejected'
    record.reject_reason = reject_reason.trim()
    record.processed_by = user.id
    saveDb(db)
    return { item: enrichBorrow(db, record) }
  }

  const borrowReturnMatch = pathname.match(/^\/borrows\/(\d+)\/return$/)
  if (borrowReturnMatch && method === 'PATCH') {
    const id = Number(borrowReturnMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const record = db.borrow_records.find((r) => r.id === id)
    if (!record) throw new ApiError('Không tìm thấy phiếu mượn.', 404)
    if (record.status !== 'borrowing') {
      throw new ApiError('Chỉ có thể nhận trả cho phiếu đang mượn.', 409)
    }
    const { copy_status = 'available', condition_note } = body || {}
    if (!['available', 'damaged', 'lost'].includes(copy_status)) {
      throw new ApiError('Tình trạng bản sao khi trả không hợp lệ.', 400)
    }
    const copy = db.book_copies.find((c) => c.id === record.copy_id)
    record.status = 'returned'
    record.return_date = new Date().toISOString()
    record.processed_by = user.id
    if (copy) {
      copy.status = copy_status
      if (condition_note !== undefined && condition_note.trim() !== '') {
        copy.condition_note = condition_note.trim()
      }
      copy.updated_at = new Date().toISOString()
    }
    saveDb(db)
    return { item: enrichBorrow(db, record) }
  }

  // ---------- REVIEWS ----------
  const bookReviewsMatch = pathname.match(/^\/books\/(\d+)\/reviews$/)
  if (bookReviewsMatch && method === 'POST') {
    const bookId = Number(bookReviewsMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['member'])
    const hasReturned = db.borrow_records.some(
      (r) => r.user_id === user.id && r.book_id === bookId && r.status === 'returned'
    )
    if (!hasReturned) {
      throw new ApiError('Chỉ bạn đọc đã trả cuốn sách này mới có thể gửi đánh giá.', 403)
    }
    if (db.reviews.some((r) => r.user_id === user.id && r.book_id === bookId)) {
      throw new ApiError('Mỗi bạn đọc chỉ có một đánh giá cho mỗi đầu sách. Bạn có thể sửa đánh giá hiện có.', 409)
    }
    const { rating, comment } = body || {}
    const numericRating = Number(rating)
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new ApiError('Điểm đánh giá phải từ 1 đến 5 sao.', 400)
    }
    const now = new Date().toISOString()
    const created = {
      id: db.nextId.reviews++,
      user_id: user.id,
      book_id: bookId,
      rating: numericRating,
      comment: comment?.trim() || '',
      status: 'visible',
      moderated_by: null,
      moderation_reason: null,
      created_at: now,
      updated_at: now,
    }
    db.reviews.push(created)
    saveDb(db)
    return { item: enrichReview(db, created) }
  }

  if (method === 'GET' && pathname === '/reviews') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const statusFilter = qs.get('status')
    const search = (qs.get('search') || '').trim().toLowerCase()
    let list = db.reviews
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((r) => enrichReview(db, r))

    if (statusFilter) list = list.filter((r) => r.status === statusFilter)
    if (search) {
      list = list.filter(
        (r) =>
          r.book_title.toLowerCase().includes(search) ||
          r.user_name.toLowerCase().includes(search) ||
          (r.comment || '').toLowerCase().includes(search)
      )
    }
    return { items: list }
  }

  const reviewModerateMatch = pathname.match(/^\/reviews\/(\d+)\/moderate$/)
  if (reviewModerateMatch && method === 'PATCH') {
    const id = Number(reviewModerateMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian'])
    const review = db.reviews.find((r) => r.id === id)
    if (!review) throw new ApiError('Không tìm thấy đánh giá.', 404)
    const { status, moderation_reason } = body || {}
    if (!['visible', 'hidden'].includes(status)) {
      throw new ApiError('Trạng thái kiểm duyệt không hợp lệ.', 400)
    }
    if (!moderation_reason?.trim()) {
      throw new ApiError('Vui lòng ghi rõ lý do ẩn hoặc hiện đánh giá.', 400)
    }
    review.status = status
    review.moderated_by = user.id
    review.moderation_reason = moderation_reason.trim()
    review.updated_at = new Date().toISOString()
    saveDb(db)
    return { item: enrichReview(db, review) }
  }

  const reviewMatch = pathname.match(/^\/reviews\/(\d+)$/)
  if (reviewMatch) {
    const id = Number(reviewMatch[1])
    const user = requireAuth(db, token)
    const idx = db.reviews.findIndex((r) => r.id === id)
    if (idx === -1) throw new ApiError('Không tìm thấy đánh giá.', 404)
    if (db.reviews[idx].user_id !== user.id) {
      throw new ApiError('Bạn chỉ có thể chỉnh sửa hoặc xóa đánh giá của chính mình.', 403)
    }

    if (method === 'PUT') {
      const { rating, comment } = body || {}
      const numericRating = Number(rating)
      if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
        throw new ApiError('Điểm đánh giá phải từ 1 đến 5 sao.', 400)
      }
      db.reviews[idx] = {
        ...db.reviews[idx],
        rating: numericRating,
        comment: comment?.trim() || '',
        updated_at: new Date().toISOString(),
      }
      saveDb(db)
      return { item: enrichReview(db, db.reviews[idx]) }
    }

    if (method === 'DELETE') {
      db.reviews.splice(idx, 1)
      saveDb(db)
      return { ok: true }
    }
  }

  // ---------- USERS ----------
  if (method === 'GET' && pathname === '/users') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian', 'admin'])
    const search = (qs.get('search') || '').trim().toLowerCase()
    const roleFilter = qs.get('role')
    const statusFilter = qs.get('status')

    let list = db.users.map((u) => {
      const loans = db.borrow_records.filter((r) => r.user_id === u.id)
      return {
        ...sanitizeUser(u),
        active_loans: loans.filter((r) => ['pending', 'borrowing'].includes(r.status)).length,
        overdue_loans: loans.filter((r) => isBorrowOverdue(r)).length,
        total_loans: loans.length,
      }
    })

    // Thủ thư chỉ xem danh sách bạn đọc
    if (user.role === 'librarian') {
      list = list.filter((u) => u.role === 'member')
    } else if (roleFilter) {
      list = list.filter((u) => u.role === roleFilter)
    }

    if (statusFilter) list = list.filter((u) => u.status === statusFilter)
    if (search) {
      list = list.filter(
        (u) =>
          u.full_name.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          (u.phone || '').toLowerCase().includes(search)
      )
    }
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return { items: list }
  }

  if (method === 'POST' && pathname === '/users') {
    const user = requireAuth(db, token)
    requireRoles(user, ['admin'])
    const { full_name, email, password, phone, role = 'librarian' } = body || {}
    if (!full_name?.trim() || !email?.trim() || !password || password.length < 6) {
      throw new ApiError('Vui lòng nhập đầy đủ họ tên, email và mật khẩu từ 6 ký tự.', 400)
    }
    if (!['member', 'librarian', 'admin'].includes(role)) {
      throw new ApiError('Vai trò không hợp lệ.', 400)
    }
    const normalizedEmail = email.trim().toLowerCase()
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throw new ApiError('Email này đã tồn tại trong hệ thống.', 409)
    }
    const now = new Date().toISOString()
    const created = {
      id: db.nextId.users++,
      full_name: full_name.trim(),
      email: normalizedEmail,
      password_plain_demo: password,
      phone: phone?.trim() || '',
      role,
      status: 'active',
      created_at: now,
      updated_at: now,
    }
    db.users.push(created)
    saveDb(db)
    return { item: sanitizeUser(created) }
  }

  const userRoleMatch = pathname.match(/^\/users\/(\d+)\/role$/)
  if (userRoleMatch && method === 'PATCH') {
    const targetId = Number(userRoleMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['admin'])
    const target = db.users.find((u) => u.id === targetId)
    if (!target) throw new ApiError('Không tìm thấy tài khoản.', 404)
    const { role } = body || {}
    if (!['member', 'librarian', 'admin'].includes(role)) {
      throw new ApiError('Vai trò không hợp lệ.', 400)
    }
    if (target.id === user.id && role !== 'admin') {
      throw new ApiError('Quản trị viên không thể tự hạ quyền của chính mình.', 403)
    }
    target.role = role
    target.updated_at = new Date().toISOString()
    saveDb(db)
    return { item: sanitizeUser(target) }
  }

  const userStatusMatch = pathname.match(/^\/users\/(\d+)\/status$/)
  if (userStatusMatch && method === 'PATCH') {
    const targetId = Number(userStatusMatch[1])
    const user = requireAuth(db, token)
    requireRoles(user, ['admin'])
    const target = db.users.find((u) => u.id === targetId)
    if (!target) throw new ApiError('Không tìm thấy tài khoản.', 404)
    const { status } = body || {}
    if (!['active', 'locked'].includes(status)) {
      throw new ApiError('Trạng thái tài khoản không hợp lệ.', 400)
    }
    if (target.id === user.id && status === 'locked') {
      throw new ApiError('Quản trị viên không thể tự khóa tài khoản của chính mình.', 403)
    }
    target.status = status
    target.updated_at = new Date().toISOString()
    saveDb(db)
    return { item: sanitizeUser(target) }
  }

  // ---------- STATISTICS ----------
  if (method === 'GET' && pathname === '/stats/overview') {
    const user = requireAuth(db, token)
    requireRoles(user, ['librarian', 'admin'])

    const borrows = db.borrow_records
    const pendingCount = borrows.filter((r) => r.status === 'pending').length
    const borrowingCount = borrows.filter((r) => r.status === 'borrowing').length
    const overdueRecords = borrows.filter((r) => isBorrowOverdue(r)).map((r) => enrichBorrow(db, r))
    const returnedCount = borrows.filter((r) => r.status === 'returned').length
    const rejectedCount = borrows.filter((r) => r.status === 'rejected').length

    const copyBreakdown = {
      total: db.book_copies.length,
      available: db.book_copies.filter((c) => c.status === 'available').length,
      borrowed: db.book_copies.filter((c) => c.status === 'borrowed').length,
      damaged: db.book_copies.filter((c) => c.status === 'damaged').length,
      lost: db.book_copies.filter((c) => c.status === 'lost').length,
    }

    const categoryDistribution = db.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      bookCount: db.books.filter((b) => b.category_id === cat.id).length,
      borrowCount: borrows.filter((r) => {
        const b = db.books.find((bk) => bk.id === r.book_id)
        return b && b.category_id === cat.id
      }).length,
    }))

    const response = {
      operations: {
        totalBooks: db.books.length,
        pendingCount,
        borrowingCount,
        overdueCount: overdueRecords.length,
        returnedCount,
        rejectedCount,
        copyBreakdown,
        categoryDistribution,
        overdueRecords,
      },
      accounts: null,
    }

    if (user.role === 'admin') {
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      response.accounts = {
        totalUsers: db.users.length,
        byRole: {
          member: db.users.filter((u) => u.role === 'member').length,
          librarian: db.users.filter((u) => u.role === 'librarian').length,
          admin: db.users.filter((u) => u.role === 'admin').length,
        },
        activeUsers: db.users.filter((u) => u.status === 'active').length,
        lockedUsers: db.users.filter((u) => u.status === 'locked').length,
        newLast30Days: db.users.filter((u) => new Date(u.created_at) >= thirtyDaysAgo).length,
        recentUsers: [...db.users]
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 5)
          .map(sanitizeUser),
      }
    }

    return response
  }

  throw new ApiError(`Endpoint không tồn tại: ${method} ${pathname}`, 404)
}
