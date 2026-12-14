# Đặc tả chức năng Library Management

Ứng dụng web hỗ trợ tra cứu sách, quản lý kho và xử lý mượn trả tại thư viện. Phạm vi dưới đây bám theo các màn hình React và REST API hiện có.

## Vai trò và quyền truy cập

| Vai trò | Chức năng |
| --- | --- |
| Khách | Xem danh mục, tìm kiếm, lọc theo thể loại hoặc tình trạng còn sách, sắp xếp và mở trang chi tiết. Đăng ký, đăng nhập và hỏi Bookie khi máy chủ đã cấu hình Gemini. |
| Bạn đọc | Đổi thông tin cá nhân, đổi mật khẩu, gửi yêu cầu mượn, theo dõi và hủy phiếu chờ duyệt. Tạo, sửa hoặc xóa đánh giá của mình. |
| Thủ thư | Thêm, sửa, xóa đầu sách, tác giả và thể loại. Thêm bản sao, cập nhật tình trạng. Duyệt, từ chối, xác nhận giao và nhận trả sách. Kiểm duyệt đánh giá, xem danh sách bạn đọc và thống kê nghiệp vụ. |
| Quản trị viên | Tạo tài khoản, đổi vai trò, khóa hoặc mở khóa tài khoản. Xem danh sách phiếu và thống kê nghiệp vụ, tài khoản. |

## Tài khoản

- Đăng ký bằng email và mã OTP có hiệu lực 3 phút. Sau khi xác minh, tài khoản mới có vai trò bạn đọc.
- Đăng nhập bằng email/mật khẩu hoặc Google khi đã cấu hình. Mật khẩu lưu dưới dạng hash bcrypt. API kiểm tra JWT, trạng thái tài khoản và vai trò cho các thao tác cần xác thực.
- Người dùng đã đăng nhập có thể xem và chỉnh sửa hồ sơ. Đăng xuất kết thúc phiên trên giao diện.

## Danh mục và kho

- Trang chi tiết hiển thị tác giả, thể loại, mô tả, tình trạng sách và các đánh giá đang hiển thị.
- Một đầu sách có thể có nhiều bản sao vật lý, mỗi bản sao có một mã vạch duy nhất. Tình trạng bản sao gồm có sẵn, giữ chỗ, đang cho mượn, hỏng hoặc mất.
- Thủ thư có thể xóa dữ liệu danh mục khi đáp ứng ràng buộc liên kết. API báo xung đột nếu dữ liệu vẫn được tham chiếu theo khóa ngoại.

## Mượn và trả sách

1. Bạn đọc chọn ngày lấy sách từ hôm nay trở đi, có thể nhập ghi chú, rồi gửi phiếu. Hệ thống yêu cầu có bản sao sẵn sàng, tối đa ba phiếu đang hoạt động, mỗi đầu sách chỉ có một phiếu đang hoạt động và bạn đọc không có sách quá hạn.
2. Phiếu mới ở trạng thái `pending`. Bạn đọc có thể hủy khi còn chờ duyệt. Thủ thư có thể từ chối kèm lý do hoặc duyệt và chọn bản sao để giữ chỗ.
3. Phiếu đã duyệt chuyển sang `reserved`. Thủ thư xác nhận giao trước khi hết hạn giữ chỗ. Khi giao, phiếu chuyển sang `borrowing` và hạn trả được tính sau 14 ngày kể từ ngày giao.
4. Khi nhận lại sách, thủ thư ghi tình trạng bản sao và phiếu chuyển sang `returned`. Phiếu đang mượn có hạn trả trước ngày hiện tại được tính là quá hạn.

## Đánh giá và báo cáo

- Bạn đọc đã trả sách được viết một đánh giá cho mỗi đầu sách, gồm 1–5 sao và nhận xét. Thủ thư có thể ẩn hoặc hiện đánh giá kèm lý do. Trang chi tiết tính điểm từ đánh giá đang hiển thị.
- Thống kê nghiệp vụ gồm tổng đầu sách, tình trạng bản sao, số phiếu theo trạng thái, phân bố theo thể loại và danh sách quá hạn. Quản trị viên xem thêm số liệu tài khoản.
- Giao diện cung cấp phản hồi khi tải dữ liệu, danh sách trống, thao tác thành công hoặc gặp lỗi. API kiểm tra dữ liệu và trả mã lỗi tương ứng.

[Xem sơ đồ dữ liệu](docs/ERD.md) · [Xem kịch bản demo](docs/DEMO.md)
