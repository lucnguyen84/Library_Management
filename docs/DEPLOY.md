# Đưa thư viện lên Vercel và Render

Giao diện dùng Vercel, API dùng một Web Service Node.js trên Render. MySQL chạy ở máy chủ riêng. Hai dịch vụ này không tự tạo MySQL. Kiểm tra hạn mức và chi phí của nhà cung cấp database, email và Gemini trước khi bật.

## 1. Chuẩn bị nhánh và MySQL

Đẩy phiên bản đã kiểm tra lên nhánh mà cả hai dịch vụ sẽ sử dụng. Chạy lệnh sau từ thư mục chứa `render.yaml` với Node.js 24.

```sh
node database/prepare-production.mjs
```

Chọn **database trống** trên MySQL 8.4 có TLS trong MySQL Workbench. Mở và chạy `database/production.sql` trong cùng một kết nối. File được tạo lại từ schema và seed, không lưu vào Git. Lệnh trên chỉ tạo file, không tự ghi vào MySQL. Không nhập `.env.demo.sql` hoặc `seed.sql` vào production.

Tài khoản nhập cần quyền tạo bảng, bảng tạm, khóa ngoại và đọc ghi. Sau khi nhập, tài khoản chạy API chỉ cần SELECT, INSERT, UPDATE, DELETE trên database này. Giới hạn mạng theo địa chỉ outbound của Render nếu nhà cung cấp hỗ trợ. Không mở MySQL trên máy cá nhân ra Internet.

Kiểm tra lần nhập đầu tiên bằng truy vấn sau. Kết quả dự kiến là 32 đầu sách, 63 bản sao, 0 người dùng và 0 phiếu. Tình trạng bản sao lấy từ danh mục mẫu, cần đối chiếu kho trước khi sử dụng thật.

```sql
SELECT (SELECT COUNT(*) FROM books) AS titles,
       (SELECT COUNT(*) FROM book_copies) AS copies,
       (SELECT COUNT(*) FROM users) AS accounts,
       (SELECT COUNT(*) FROM borrow_records) AS loans;
```

## 2. Tạo API trên Render

Chọn **New → Blueprint**, kết nối kho Git và chọn nhánh chứa `render.yaml`. Blueprint đặt Root Directory là `server`, dùng `npm ci --omit=dev`, `npm start`, gói Free, kiểm tra `/api/health` và tự sinh JWT_SECRET. Không đặt PORT thủ công.

| Biến trên Render | Giá trị |
|---|---|
| CORS_ORIGIN | URL chính thức của frontend, ví dụ `https://thu-vien-nhom.vercel.app`. Khi chưa biết URL, dùng `https://pending.invalid`, rồi cập nhật ở bước 3. |
| DB_HOST, DB_PORT, DB_NAME | Tên máy chủ khớp chứng chỉ, cổng và tên database MySQL đã nhập. |
| DB_USER, DB_PASSWORD | Tài khoản ứng dụng, không dùng tài khoản quản trị MySQL. |
| DB_SSL | Blueprint đặt `true`. |
| DB_SSL_CA | Nếu máy chủ dùng CA riêng, thêm biến này vào Environment với nội dung PEM của CA, có thể thay xuống dòng bằng `\n`. Lưu và triển khai lại. |
| GOOGLE_CLIENT_ID | OAuth Client ID loại Web Application, giống hệt giá trị phía Vercel. |
| GMAIL_USER | Địa chỉ Gmail đã cấp quyền gửi OTP. Tên hiển thị là Thư viện Công cộng. |
| GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET | OAuth Web Client riêng cho Gmail API. Giữ nguyên GOOGLE_CLIENT_ID cho đăng nhập. |
| GMAIL_REFRESH_TOKEN | Token của Gmail gửi thư, được cấp bằng chính client trên với quyền gmail.send và Access type Offline. |
| GEMINI_API_KEY, GEMINI_MODEL | Key riêng cho production và tên model được phép dùng trong Google AI Studio, không kèm tiền tố `models/`. |

Nếu tạo Web Service thủ công, sao chép cả các biến cố định trong Blueprint và tự đặt JWT_SECRET ngẫu nhiên riêng, tối thiểu 32 ký tự. Không đưa khóa bí mật vào Git, Vercel hoặc các biến `VITE_*`. Thu hồi mật khẩu ứng dụng Gmail đã chia sẻ trước đây.

[Render Free](https://render.com/docs/free) chặn các cổng SMTP thông thường. Bật Gmail API và cấp quyền https://www.googleapis.com/auth/gmail.send bằng tài khoản gửi thư trong [OAuth Playground](https://developers.google.com/oauthplayground/) với Use your own OAuth credentials. Nếu ứng dụng External ở chế độ Testing, refresh token cho Gmail thường hết hạn sau 7 ngày. Kiểm tra trạng thái xuất bản và cấp lại token trước khi chạy dài hạn. Local dùng Gmail API khi có GMAIL_REFRESH_TOKEN, nếu để trống sẽ dùng SMTP. Không đưa mật khẩu ứng dụng Gmail lên Render.

Chờ API chạy rồi mở `https://TEN-DICH-VU.onrender.com/api/health` và `/api/books` để kiểm tra dịch vụ và database. Dùng URL Render thực tế hiển thị trong dashboard ở bước tiếp theo.

## 3. Tạo frontend trên Vercel

Import cùng kho Git, chọn đúng Production Branch và **Root Directory = client**. Dùng Node.js 24 và giữ lệnh build trong `client/vercel.json`. Đặt hai biến trước khi build.

| Biến trên Vercel | Giá trị |
|---|---|
| VITE_API_BASE_URL | `https://TEN-DICH-VU.onrender.com/api`, bắt buộc có `/api` |
| VITE_GOOGLE_CLIENT_ID | Cùng OAuth Web Client ID trên Render |

Sau khi deploy, đặt lại CORS_ORIGIN trên Render bằng URL production chính xác của Vercel, không kèm đường dẫn hoặc dấu gạch chéo cuối. Nhiều origin được phân cách bằng dấu phẩy. Chỉ thêm các domain tin cậy. Thêm cùng URL vào [Authorized JavaScript origins của Google](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Giữ localhost cho nhóm phát triển nếu dùng chung Client ID. Nếu sửa biến VITE, cần build lại Vercel.

## 4. Khởi tạo quản trị viên và nghiệm thu

1. Đăng ký tài khoản của người quản trị trên website và hoàn tất OTP hoặc đăng nhập Google bằng email đó. Không dùng tài khoản mẫu.
2. Trong MySQL Workbench, tìm đúng ID và email vừa xác thực. Thay cả hai giá trị mẫu trong lệnh UPDATE, chạy một lần và kiểm tra chỉ có một dòng thay đổi.

```sql
SELECT id, email, role, status FROM users WHERE email = 'admin@example.org';
UPDATE users SET role = 'admin'
WHERE id = 123 AND email = 'admin@example.org' AND role = 'member' AND status = 'active';
```

3. Đăng xuất, đăng nhập lại rồi tạo thủ thư từ mục Tài khoản & quyền. Kiểm tra tải lại trực tiếp `/profile` và `/statistics`, đăng nhập Google, OTP đăng ký và quên mật khẩu, Bookie, gửi phiếu, duyệt, giao và trả sách.
4. Thiết lập sao lưu MySQL và theo dõi lỗi, hạn mức gửi email và Gemini. Chỉ chạy test tích hợp trên database thử riêng.

Render Free có thể ngủ khi không có lưu lượng. Lần truy cập tiếp theo có thể chậm. Tác vụ thu hồi bản sao hết hạn chạy lại khi API khởi động. OTP, phiên đặt lại mật khẩu và giới hạn theo IP lưu trong bộ nhớ một tiến trình, mất khi khởi động lại. Khi chạy nhiều phiên bản cần chuyển các trạng thái này sang kho lưu trữ dùng chung.

## Chạy local

Sau khi kéo bản mới, chạy `npm ci` trong `server` để cài thư viện mới. Giữ cấu hình local và dùng `npm run dev` trong từng thư mục `client` và `server`. Proxy Vite vẫn nhận `/api` như trước.
