# Cài đặt và chạy local

## Yêu cầu

- Node.js 22 trở lên và npm.
- MySQL 8.x đang chạy và MySQL CLI (`mysql`) có trong PATH.
- PowerShell trên Windows hoặc terminal tương đương.

## 1. Khởi tạo database

Từ thư mục gốc repo, kết nối MySQL bằng tài khoản có quyền tạo database:

```powershell
mysql -h 127.0.0.1 -P 3306 -u root -p
```

Tại dấu nhắc `mysql>`, nạp schema trước, rồi dữ liệu mẫu:

```sql
SOURCE C:/duong-dan-den-repo/database/schema.sql;
SOURCE C:/duong-dan-den-repo/database/seed.sql;
SHOW TABLES;
```

Thay `C:/duong-dan-den-repo` bằng đường dẫn tuyệt đối trên máy. `schema.sql` tạo database `library_db`. Có thể chạy lại `seed.sql`. Tài khoản demo mặc định bị khóa. Xem bước 5 để mở tài khoản quản trị trên máy phát triển.

Nếu `mysql` không có trong PATH trên Windows, gọi `mysql.exe` bằng đường dẫn cài MySQL, ví dụ:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p
```

## 2. Cấu hình và chạy backend

Mở terminal thứ nhất tại thư mục gốc:

```powershell
cd server
Copy .env.example .env
npm ci
```

Mở `server/.env` và chỉnh `DB_PASSWORD` theo mật khẩu MySQL. `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_NAME` phải khớp cấu hình MySQL. API yêu cầu `JWT_SECRET`; tạo giá trị ngẫu nhiên dài ít nhất 32 ký tự:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Dán kết quả vào `JWT_SECRET` trong `server/.env`. `GOOGLE_CLIENT_ID` chỉ cần nếu bật đăng nhập Google. Chạy backend:

```powershell
npm run dev
```

Server mặc định ở `http://localhost:3000`. Kiểm tra nhanh tại `http://localhost:3000/api/health`, kết quả mong đợi là `{"ok":true}`. Backend sẽ thoát nếu không kết nối được DB hoặc thiếu JWT secret.

## 3. Cấu hình và chạy frontend

Mở terminal thứ hai tại thư mục gốc:

```powershell
cd client
Copy .env.example .env
npm ci
npm run dev
```

Mở `client/.env`. Có thể giữ `VITE_API_BASE_URL=http://localhost:3000/api` để gọi trực tiếp API; hoặc đặt thành `/api` để đi qua proxy Vite đã khai báo trong `client/vite.config.js`. Vite mặc định dùng `http://localhost:5173` và không tự đổi cổng nếu cổng này đang bận.

Truy cập http://localhost:5173. Khi dừng, nhấn `Ctrl+C` trong từng terminal.

## 4. Đăng nhập Google (tùy chọn)

Tạo OAuth 2.0 Client ID loại Web trong Google Cloud Console, khai báo origin `http://localhost:5173`, rồi đặt cùng Client ID vào `GOOGLE_CLIENT_ID` trong `server/.env` và `VITE_GOOGLE_CLIENT_ID` trong `client/.env`. Khởi động lại cả hai tiến trình sau khi đổi biến môi trường.

## 5. Tài khoản demo và Gmail OTP

Sau khi cài dependency backend, chạy lệnh dưới đây trong thư mục `server/` để tạo mật khẩu demo mới và hash bcrypt tương ứng:

```powershell
node -e "const password = require('node:crypto').randomBytes(12).toString('hex'); console.log(password); console.log(require('bcryptjs').hashSync(password, 12))"
```

Giữ riêng dòng đầu tiên để đăng nhập. Trong cùng một phiên MySQL CLI, đặt hash từ dòng thứ hai rồi nạp lại seed:

```sql
SET @demo_admin_hash = '<hash bcrypt ở dòng thứ hai>';
SOURCE C:/duong-dan-den-repo/database/seed.sql;
```

Đăng nhập bằng `admin@demo.invalid` và mật khẩu vừa tạo. Dùng trang Quản lý người dùng để tạo tài khoản bạn đọc và thủ thư cho buổi demo.

Để thử đăng ký bằng email, điền địa chỉ Gmail gửi thư vào `GMAIL_USER` và mật khẩu ứng dụng vào `GMAIL_APP_PASSWORD` trong `server/.env`. Khởi động lại backend và dùng mã nhận được trong vòng 3 phút.

## Lệnh hữu ích

Trong `server/`:

```powershell
npm run dev      # chạy API với tự khởi động lại khi sửa code
npm start        # chạy API thường
npm test         # chạy Node.js test runner
```

Trong `client/`:

```powershell
npm run dev      # chạy Vite
npm run build    # build frontend vào client/dist
```

## Xử lý lỗi thường gặp

- **Backend báo không kết nối được MySQL:** xác nhận dịch vụ MySQL đang chạy, `DB_*` đúng, database đã tạo và cổng `3306` truy cập được.
- **Thiếu `JWT_SECRET`:** đặt giá trị trong `server/.env`, sau đó khởi động lại backend.
- **Frontend không gọi được API:** kiểm tra backend ở cổng `3000` và `VITE_API_BASE_URL`. Nếu dùng URL trực tiếp, `CORS_ORIGIN` phải cho phép origin frontend (mặc định `http://localhost:5173`).
- **Cổng frontend đã sử dụng:** giải phóng cổng `5173`; cấu hình Vite đang bật `strictPort`.
- **Đổi `.env` nhưng cấu hình cũ vẫn còn:** dừng rồi chạy lại tiến trình tương ứng để nạp lại cấu hình.

## Ghi chú bảo mật

Không commit `server/.env` hoặc thông tin mật khẩu/token thật. Dùng `.env.example` làm mẫu; không dùng khóa JWT phát triển cho môi trường triển khai.

## Trợ lý sách trên trang danh mục

Cuốn sách nổi **Bookie** mở khung trò chuyện khi nhấn và có thể kéo đến vị trí khác. Backend lấy danh mục từ MySQL rồi gọi Gemini để gợi ý hoặc tóm tắt sách theo mô tả của thư viện.

Tạo khóa trong [Google AI Studio](https://aistudio.google.com/apikey), điền vào `GEMINI_API_KEY` trong `server/.env` trên máy chạy backend, rồi khởi động lại backend. Tất cả bạn đọc dùng chung backend đó có thể mở Bookie ngay trong trình duyệt. Có thể đổi mô hình bằng `GEMINI_MODEL` nếu cần.
