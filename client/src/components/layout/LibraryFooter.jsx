import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CaretDown, FacebookLogo, Envelope, Phone } from '@phosphor-icons/react'
import Modal from '../ui/Modal'

const help = {
  'Giới thiệu': [
    ['Khám phá kho sách', 'Tìm sách theo tên, tác giả hoặc ISBN. Bạn có thể lọc theo thể loại và xem số bản còn sẵn trước khi đến thư viện.'],
    ['Đồng hành cùng Bookie', 'Nhấn vào Bookie và kể về chủ đề bạn quan tâm để nhận gợi ý sách hoặc xem tóm tắt nội dung.'],
  ],
  'Hướng dẫn mượn sách': [
    ['1. Chọn sách', 'Đăng nhập bằng tài khoản bạn đọc. Trong “Danh mục sách”, mở cuốn còn bản sẵn và chọn “Gửi yêu cầu mượn sách”.'],
    ['2. Hẹn ngày lấy', 'Chọn ngày đến thư viện, thêm ghi chú nếu cần rồi nhấn “Gửi yêu cầu”.'],
    ['3. Theo dõi và nhận sách', 'Mở “Phiếu mượn của tôi”. Khi phiếu chuyển sang “Chờ nhận”, xem hạn giữ trong “Chi tiết” và đến quầy trước thời điểm đó.'],
    ['4. Trả sách', 'Kiểm tra hạn trả trên phiếu và mang sách đến quầy. Sau khi thủ thư xác nhận, phiếu sẽ chuyển sang “Đã trả”.'],
  ],
  'Quy định thư viện': [
    ['Hạn mức mượn', 'Mỗi bạn đọc được mở tối đa 5 phiếu, tính cả phiếu chờ duyệt, chờ nhận và đang mượn. Mỗi đầu sách chỉ được có một phiếu đang mở.'],
    ['Thời gian giữ sách', 'Sách được giữ đến hết ngày hẹn lấy. Nếu thủ thư duyệt trong ngày hẹn, sách được giữ 24 giờ kể từ lúc duyệt.'],
    ['Hạn trả và gia hạn', 'Hạn trả mặc định là 14 ngày kể từ ngày nhận sách. Nếu cần thêm thời gian, bạn có thể đề nghị thủ thư gia hạn.'],
    ['Sách quá hạn', 'Bạn chưa thể gửi yêu cầu mượn mới khi còn sách quá hạn. Hãy đến quầy trả sách hoặc liên hệ thủ thư để được hỗ trợ.'],
  ],
  'Câu hỏi thường gặp': [
    ['Làm sao để hủy yêu cầu mượn sách?', 'Vào “Phiếu mượn của tôi”, tìm phiếu đang “Chờ duyệt”, nhấn “Hủy phiếu” rồi xác nhận. Bạn chỉ có thể tự hủy khi phiếu còn chờ duyệt.'],
    ['Nếu tôi không đến lấy sách đúng hẹn thì sao?', 'Mở “Chi tiết” để xem “Hạn giữ phiếu mượn”. Khi hết hạn, hệ thống tự hủy phiếu và trả sách về kho. Bạn có thể gửi yêu cầu mới nếu sách còn sẵn.'],
    ['Tôi có thể gia hạn ngày trả sách không?', 'Bạn có thể đề nghị thủ thư gia hạn cả khi sách đã quá hạn. Sau khi thủ thư xác nhận, xem hạn trả mới trong “Phiếu mượn của tôi”.'],
    ['Tôi liên hệ thủ thư xử lý phiếu bằng cách nào?', 'Nhấn “Chi tiết” trên phiếu để xem tên và số điện thoại của thủ thư xử lý gần nhất. Nếu chưa có số điện thoại, bạn có thể đến quầy mượn trả.'],
    ['Khi nào tôi có thể đánh giá sách?', 'Khi phiếu chuyển sang “Đã trả”, nhấn “Viết / xem đánh giá” ngay dưới nút “Chi tiết”. Bạn có thể chấm từ 1 đến 5 sao và viết nhận xét.'],
  ],
  'Liên hệ': [
    ['Tại quầy mượn trả', 'Gặp thủ thư để được hỗ trợ về tài khoản, tìm sách hoặc gia hạn. Nếu cần tra cứu phiếu, hãy chuẩn bị mã phiếu và tên sách.'],
    ['Theo phiếu mượn', 'Mở “Phiếu mượn của tôi” và chọn “Chi tiết” để xem thông tin liên hệ của thủ thư đã xử lý phiếu.'],
  ],
}

function HelpContent({ topic }) {
  const isFaq = topic === 'Câu hỏi thường gặp'
  return (
    <div className="footer-help">
      {help[topic].map(([title, text]) => isFaq ? (
        <details key={title} name="library-faq">
          <summary>{title}<CaretDown size={18} weight="bold" aria-hidden="true" /></summary>
          <p>{text}</p>
        </details>
      ) : (
        <section key={title}>
          <strong>{title}</strong>
          <p>{text}</p>
        </section>
      ))}
    </div>
  )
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
    <Modal isOpen={!!topic} title={topic} onClose={() => setTopic('')}>
      {topic && <HelpContent topic={topic} />}
    </Modal>
  </footer>
}
