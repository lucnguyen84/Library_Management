# Kịch bản demo và trình bày

Thời lượng gợi ý 5–7 phút. Chạy [cài đặt local](SETUP.md) trước buổi demo. Nạp dữ liệu mẫu, tạo tài khoản quản trị thử và dùng trang Quản lý người dùng để tạo bạn đọc, thủ thư. Chuẩn bị một đầu sách có bản sao sẵn sàng và đăng nhập bằng các hồ sơ trình duyệt riêng để chuyển vai trò nhanh.

| Bước | Thao tác | Kết quả mong đợi |
| --- | --- | --- |
| 1 · Khách | Mở danh mục, tìm sách, lọc thể loại hoặc tình trạng rồi mở chi tiết. | Danh sách thay đổi theo bộ lọc. Chi tiết hiển thị thông tin sách và tình trạng bản sao. |
| 2 · Bạn đọc | Đăng nhập. Từ chi tiết sách, chọn hôm nay làm ngày nhận và gửi yêu cầu. Mở Phiếu mượn của tôi. | Phiếu mới ở trạng thái Chờ duyệt. Gửi trùng cùng đầu sách bị chặn. |
| 3 · Thủ thư | Mở hàng đợi, duyệt phiếu và chọn bản sao. Xác nhận giao sách với thông tin nhận rồi xác nhận trả. | Phiếu lần lượt chuyển sang Giữ chỗ, Đang mượn và Đã trả. Kho cập nhật theo thao tác. |
| 4 · Bạn đọc và thủ thư | Bạn đọc chấm sao, viết nhận xét. Thủ thư ẩn đánh giá kèm lý do. | Đánh giá đã ẩn biến mất khỏi chi tiết sách công khai. |
| 5 · Thủ thư | Tạo một đầu sách thử, xem chi tiết, sửa tên rồi xóa đầu sách thử chưa có dữ liệu liên kết. | Trình bày đủ Create, Read, Update, Delete qua giao diện. |
| 6 · Quản trị viên | Tạo một tài khoản thử, đổi vai trò, khóa rồi mở khóa. Mở trang thống kê. | Danh sách phản ánh thay đổi. Quản trị viên thấy thống kê tài khoản. |

Nếu đã cấu hình Gmail, trình diễn đăng ký và xác minh OTP. Nếu đã cấu hình Gemini, mở Bookie và yêu cầu gợi ý sách trong kho.

## Phân công trình bày đề xuất

Danh sách dưới đây lấy từ README trong lịch sử Git. Nhóm cần xác nhận danh sách hiện tại và thay nội dung đề xuất bằng phần từng người thực sự thực hiện trước khi nộp.

| Thành viên | Phần trình bày đề xuất |
| --- | --- |
| Đoàn Phương Duy | Schema, phân quyền, dữ liệu mẫu , danh mục và luồng bạn đọc ở bước 1–2. |
| Nguyễn Văn Lực | API, quản lý kho, xử lý phiếu mượn và CRUD ở bước 3–5. |
| Ngô Minh Quang | Schema, phân quyền, dữ liệu mẫu Giao diện và thống kê ở bước 6. |

Mỗi người nói ngắn về phần mã mình thực hiện, thao tác trên giao diện và kết quả tương ứng.
