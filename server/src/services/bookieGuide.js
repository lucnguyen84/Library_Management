import { MAX_ACTIVE_LOANS } from '../config/loanPolicy.js'
// Screen names and rules mirror AppShell, memberRoutes, libraryReadRoutes and librarianLoans.
export const libraryGuide = `
Khách và các vai trò đều xem được Danh mục sách. Tìm theo tên sách, tác giả hoặc ISBN, lọc thể loại, tình trạng còn bản, sắp xếp theo tên, mới nhập, điểm hoặc số bản còn. Mở đầu sách để xem mô tả, tác giả, số bản và đánh giá công khai.
Đăng ký bằng email tạo tài khoản bạn đọc sau khi xác minh OTP 6 số gửi qua email. Mã có hiệu lực 3 phút, được gửi lại khi hết thời gian. Sau 5 lần nhập sai phải chờ gửi lại. Thoát trước khi xác minh thì chưa tạo tài khoản. Email là duy nhất. Đăng nhập Google cùng email dùng lại tài khoản hiện có. Tài khoản bị khóa cần liên hệ quản trị viên. Trong Hồ sơ của tôi, người đăng nhập có thể sửa họ tên, điện thoại hoặc đổi mật khẩu bằng mật khẩu hiện tại; mật khẩu mới ít nhất 6 ký tự.
Bạn đọc mở chi tiết đầu sách, chọn Gửi yêu cầu mượn sách, chọn ngày lấy từ hôm nay trở đi và có thể ghi chú tối đa 500 ký tự. Cần có bản sẵn sàng. Mỗi người có tối đa ${MAX_ACTIVE_LOANS} phiếu đang mở tính gộp Chờ duyệt, Chờ nhận, Đang mượn. Không mở thêm phiếu cùng đầu sách hoặc khi đang có sách quá hạn. Gửi yêu cầu chưa giữ bản sao. Vào Phiếu mượn của tôi để lọc theo trạng thái, xem ngày hẹn, hạn trả và lý do từ chối hoặc hủy. Chỉ tự hủy phiếu của mình khi còn Chờ duyệt, nhấn Hủy phiếu rồi xác nhận.
Thủ thư mở Duyệt mượn & trả, lọc Chờ duyệt, nhấn Chi tiết rồi Duyệt giữ sách và chọn mã vạch bản sao đúng đầu sách đang sẵn sàng. Khi từ chối (ví dụ hết bản) cần nhập lý do. Duyệt thành công chuyển phiếu sang Chờ nhận và giữ riêng bản sao. Sách được giữ hết ngày hẹn và thêm trọn ngày kế tiếp. Ví dụ hẹn ngày 10 thì hết lúc 00:00 ngày 12. Hết hạn chưa giao, hệ thống tự hủy và giải phóng bản sao.
Khi bạn đọc tới quầy, thủ thư mở Chi tiết phiếu Chờ nhận, xác nhận giao sách, kiểm tra điện thoại (ưu tiên số trong hồ sơ) và nhập địa chỉ. Lúc xác nhận giao, phiếu mới chuyển sang Đang mượn. Hạn trả tự tính 14 ngày từ ngày giao thực tế. Phiếu đang mượn có hạn trả trước hôm nay là quá hạn. Khi bạn đọc mang sách trả, thủ thư chọn Nhận trả trong chi tiết phiếu, ghi tình trạng bản sao sẵn sàng, hư hỏng hoặc mất, thêm ghi chú nếu cần. Phiếu chuyển Đã trả.
Sau khi có phiếu Đã trả cho đầu sách, bạn đọc mở trang sách và viết một đánh giá cho đầu sách đó, chấm 1–5 sao, nhận xét ít nhất 5 ký tự. Có thể sửa hoặc xóa đánh giá của mình. Thủ thư vào Kiểm duyệt đánh giá để ẩn hoặc hiển thị lại và ghi lý do.
Thủ thư vào Quản lý kho để thêm, sửa, xóa đầu sách, tác giả, thể loại. Khi thêm đầu sách chọn tác giả và thể loại. Để có sách sẵn cho mượn, vào Bản sao & Mã vạch và thêm từng bản vật lý với mã vạch duy nhất. Có thể cập nhật ghi chú và tình trạng bản sao; bản đang giữ hoặc đang cho mượn chuyển trạng thái qua nghiệp vụ mượn trả. Dữ liệu đang được tham chiếu có thể bị chặn xóa. Mục Bạn đọc cho thủ thư tra cứu thông tin, trạng thái tài khoản, số phiếu đang mở, quá hạn, tổng lượt mượn và ngày đăng ký.
Quản trị viên vào Tài khoản & quyền để tìm theo họ tên, email, điện thoại, lọc vai trò hoặc trạng thái, tạo tài khoản, đổi vai trò và khóa hoặc mở khóa. Quản trị viên không thể tự hạ quyền hoặc tự khóa. Lịch sử mượn trả cho quản trị viên xem và lọc phiếu, mở Chi tiết. Việc duyệt, từ chối, giao và nhận trả thuộc thủ thư.
Thống kê dành cho thủ thư và quản trị viên, gồm phiếu chờ duyệt, đang mượn, quá hạn, tình trạng kho, phân bổ theo thể loại và danh sách phiếu quá hạn. Quản trị viên còn xem thống kê tài khoản, tài khoản mới và phân bổ vai trò.
`.trim()

const destinations = [
  ['/', 'Danh mục sách', ['guest', 'member', 'librarian', 'admin']],
  ['/login', 'Đăng nhập', ['guest']],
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
