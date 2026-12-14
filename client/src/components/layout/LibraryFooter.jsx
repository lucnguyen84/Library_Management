import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, FacebookLogo, Envelope, Phone } from '@phosphor-icons/react'
import Modal from '../ui/Modal'

const help = {
  'Giới thiệu': 'Thư viện Công cộng kết nối bạn đọc với sách văn học, khoa học, lịch sử, công nghệ và kỹ năng.',
  'Hướng dẫn mượn sách': 'Đăng nhập bằng tài khoản bạn đọc, mở đầu sách và chọn “Gửi yêu cầu mượn sách”. Chọn ngày lấy rồi theo dõi kết quả trong “Phiếu mượn của tôi”.',
  'Quy định thư viện': 'Mỗi bạn đọc được mở tối đa 5 phiếu, tính cả phiếu chờ duyệt, chờ nhận và đang mượn. Hạn trả là 14 ngày kể từ ngày nhận sách.',
  'Câu hỏi thường gặp': 'Làm sao hủy yêu cầu? Mở “Phiếu mượn của tôi” và chọn “Hủy phiếu” khi phiếu còn chờ duyệt. Khi nào được đánh giá sách? Sau khi thủ thư xác nhận đã nhận lại sách.',
  'Liên hệ': 'Bạn có thể gặp thủ thư tại quầy mượn trả để được hỗ trợ về tài khoản, sách và phiếu mượn.',
}

export default function LibraryFooter() {
  const [topic, setTopic] = useState('')
  const topicButton = name => <button key={name} type="button" onClick={() => setTopic(name)}>{name}</button>
  return <footer className="app-footer">
    <div className="app-footer__inner">
      <section>
        <h2><BookOpen size={24} aria-hidden="true" /> THƯ VIỆN CÔNG CỘNG</h2>
        <p>Không gian tri thức dành cho mọi người.</p>
        <p>Kết nối cộng đồng với nguồn tri thức phong phú, lan tỏa văn hóa đọc và xây dựng xã hội học tập.</p>
      </section>
      <nav aria-label="Liên kết nhanh">
        <h2>Liên kết nhanh</h2>
        <Link to="/" onClick={() => window.scrollTo(0, 0)}>Trang chủ</Link>
        <Link reloadDocument to="/#catalog-search">Khám phá sách</Link>
        <Link to="/?sort=newest" onClick={() => window.scrollTo(0, 0)}>Sách mới</Link>
        {topicButton('Giới thiệu')}
      </nav>
      <nav aria-label="Hỗ trợ bạn đọc">
        <h2>Hỗ trợ bạn đọc</h2>
        {Object.keys(help).slice(1).map(topicButton)}
      </nav>
      <div className="footer-bottom">
        <small>© 2026 Thư viện Công cộng. All rights reserved.</small>
        <div className="footer-icons" aria-hidden="true"><FacebookLogo /><Envelope /><Phone /></div>
      </div>
    </div>
    <Modal isOpen={!!topic} title={topic} onClose={() => setTopic('')}><p>{help[topic]}</p></Modal>
  </footer>
}
