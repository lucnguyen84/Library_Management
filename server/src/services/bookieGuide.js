import { MAX_ACTIVE_LOANS } from '../config/loanPolicy.js'

const sections = [
  [/tim kiem|tra cuu|bo loc|sap xep|danh muc|isbn/, 'Danh mục sách: tìm tên, tác giả hoặc ISBN, lọc thể loại và tình trạng, sắp xếp theo tên, ngày nhập, điểm hoặc số bản còn.'],
  [/dang nhap|dang ky|google|email|gmail|otp|mat khau|ho so|tai khoan/, 'Email duy nhất, đăng nhập Google cùng email dùng lại tài khoản. Đăng ký hoặc Quên mật khẩu dùng OTP email 6 số trong 3 phút, sai 5 lần chờ hết hạn để gửi lại. Hồ sơ của tôi cho sửa tên, điện thoại và đổi mật khẩu bằng mật khẩu hiện tại. Mật khẩu mới từ 6 ký tự.'],
  [/muon|phieu|qua han|huy|dat sach|giu sach/, `Bạn đọc mở chi tiết sách còn bản → Gửi yêu cầu mượn sách → chọn ngày lấy từ hôm nay, ghi chú tối đa 500 ký tự. Tối đa ${MAX_ACTIVE_LOANS} phiếu Chờ duyệt + Chờ nhận + Đang mượn. Chặn trùng đầu sách hoặc có sách quá hạn. Phiếu mượn của tôi → Hủy phiếu chỉ khi Chờ duyệt.`],
  [/muon|duyet|phieu|nhan sach|lay sach|hen|giu|tu choi|uu tien/, 'Thủ thư vào Duyệt mượn & trả → Chờ duyệt → Chi tiết → Duyệt giữ sách, chọn mã vạch còn sẵn đúng đầu sách hoặc Từ chối kèm lý do. Thiếu bản ưu tiên phiếu gửi trước, cùng giây xét mã nhỏ hơn. Duyệt xong Chờ nhận, giữ hết ngày hẹn lấy (duyệt trong ngày hẹn thì giữ 24 giờ từ lúc duyệt), rồi tự hủy và trả bản về kho.'],
  [/muon|phieu|giao|nhan sach|tra sach|han tra|gia han|qua han|bao lau|mat sach|hu hong/, 'Thủ thư mở Chi tiết phiếu Chờ nhận → Xác nhận giao sách, nhập địa chỉ và số điện thoại nếu hồ sơ thiếu. Hạn trả 14 ngày từ ngày giao thực tế. Bạn đọc có thể nhờ thủ thư mở Chi tiết phiếu đang mượn hoặc quá hạn → Gia hạn → chọn ngày sau cả hôm nay và hạn cũ → Xác nhận gia hạn. Trả tại quầy → thủ thư chọn Nhận trả, ghi tình trạng sẵn sàng, hư hỏng hoặc mất.'],
  [/danh gia|nhan xet|cham sao|kiem duyet/, 'Bạn đọc đã trả sách được đánh giá một lần mỗi đầu sách trong chi tiết sách, 1–5 sao và nhận xét từ 5 ký tự, được sửa hoặc xóa. Thủ thư ẩn hoặc hiện lại kèm lý do trong Kiểm duyệt đánh giá.'],
  [/kho|ma vach|ban sao|them sach|sua sach|xoa sach|ban doc|thu thu/, 'Thủ thư quản lý đầu sách, tác giả, thể loại ở Quản lý kho. Thêm bản vật lý ở Bản sao & Mã vạch với mã duy nhất. Bản đang giữ hoặc cho mượn đổi trạng thái qua mượn trả. Mục Bạn đọc tra cứu liên hệ, trạng thái và số phiếu.'],
  [/admin|quan tri|quyen|khoa|vai tro|lich su|tai khoan|thong ke/, 'Quản trị viên vào Tài khoản & quyền để tạo, lọc, đổi vai trò, khóa hoặc mở khóa, không tự khóa hay hạ quyền. Lịch sử mượn trả chỉ xem. Thống kê kho, thể loại và quá hạn dành cho thủ thư, quản trị viên xem thêm thống kê tài khoản.'],
]

export function guideFor(query) {
  const general = /chuc nang|he thong|lam duoc gi|quy dinh thu vien/.test(query)
  return sections.filter(([pattern]) => general || pattern.test(query)).map(([, text]) => text).join('\n')
}

const destinations = [
  ['/', 'Danh mục sách', ['guest', 'member', 'librarian', 'admin']],
  ['/login', 'Đăng nhập', ['guest']],
  ['/forgot-password', 'Quên mật khẩu', ['guest']],
  ['/register', 'Đăng ký', ['guest']],
  ['/profile', 'Hồ sơ của tôi', ['member', 'librarian', 'admin']],
  ['/my-borrows', 'Phiếu mượn của tôi', ['member']],
  ['/librarian/inventory', 'Quản lý kho', ['librarian']],
  ['/librarian/borrows', 'Duyệt mượn & trả', ['librarian']],
  ['/librarian/borrows', 'Lịch sử mượn trả', ['admin']],
  ['/librarian/reviews', 'Kiểm duyệt đánh giá', ['librarian']],
  ['/librarian/members', 'Bạn đọc', ['librarian']],
  ['/admin/users', 'Tài khoản & quyền', ['admin']],
  ['/statistics', 'Thống kê', ['librarian', 'admin']],
]

export function screensFor(role) {
  return destinations.filter(([, , roles]) => roles.includes(role)).map(([path, label]) => ({ path, label }))
}
