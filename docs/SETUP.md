# Cài đặt và chạy local

## Yêu cầu

- Node.js và npm (phiên bản LTS hiện hành được khuyến nghị).
- MySQL 8.x đang chạy và MySQL CLI (`mysql`) có trong PATH.
- PowerShell trên Windows hoặc terminal tương đương.

## 1. Khởi tạo database

Từ thư mục gốc repo, kết nối MySQL bằng tài khoản có quyền tạo database:

```powershell
mysql -h 127.0.0.1 -P 3306 -u root -p
```

Tại dấu nhắc `mysql>`, nạp schema trước, rồi dữ liệu mẫu:

```sql
SOURCE D:/tts/Library_Management-git/database/schema.sql;
SOURCE D:/tts/Library_Management-git/database/seed.sql;
SHOW TABLES;
```

### Cập nhật database đã tạo trước khi thêm ngày lấy sách

Phiếu mượn có thêm hai cột: `pickup_date` (ngày bạn đọc muốn lấy sách) và `reader_note` (ghi chú tùy chọn, tối đa 500 ký tự). Database mới đã có hai cột này trong `database/schema.sql`.

Với database cũ, sau khi pull code, mở [001_borrow_pickup.sql](../database/migrations/001_borrow_pickup.sql) trong MySQL Workbench bằng tài khoản có quyền `ALTER` trên `library_db` và chạy một lần. Script giữ nguyên các phiếu đã có. Sau đó khởi động lại backend để nạp API mới.

`schema.sql` tạo database `library_db`. `seed.sql` có thể chạy lại; tài khoản demo mặc định bị khóa. Muốn đăng nhập thử bằng tài khoản demo, cần tự cấu hình hash bcrypt theo ghi chú trong `database/seed.sql` hoặc tạo tài khoản qua chức năng đăng ký và cấp vai trò phù hợp trực tiếp trong DB.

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
