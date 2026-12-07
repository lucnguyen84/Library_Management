# Quản lý thư viện

Ứng dụng giúp bạn đọc tìm sách, gửi yêu cầu mượn và theo dõi hạn trả. Thủ thư quản lý từng cuốn theo mã vạch, từ lúc nhập kho đến lúc giao và nhận lại sách. Quản trị viên phụ trách tài khoản và quyền truy cập.

**Trạng thái dự án:** Thư mục `client/` đã hoàn thiện toàn bộ giao diện React + Vite + React Router. Thư mục `server/` đã triển khai API Node.js + Express + MySQL cho xác thực người dùng (đăng ký, đăng nhập, đăng nhập bằng Google, phiên JWT) và tra cứu danh mục/chi tiết sách. Thư mục `database/` chứa script tạo bảng và dữ liệu mẫu. Xem [yêu cầu dự án](MOCK_PROJECT_REQUIREMENTS.md).

## Màn hình và quyền sử dụng

| Màn hình | Ai được dùng | Chức năng |
| --- | --- | --- |
| Danh mục và chi tiết sách | Tất cả, kể cả khách | Tìm theo tên, lọc theo thể loại, sắp xếp danh sách. Xem tác giả, mô tả, số bản còn, điểm trung bình và đánh giá công khai. |
| Đăng ký, đăng nhập và hồ sơ | Khách đăng ký hoặc đăng nhập. Người đã đăng nhập quản lý hồ sơ | Đăng ký luôn tạo tài khoản bạn đọc (`member`). Hỗ trợ đăng nhập bằng Google (tự tạo tài khoản `member` cho email mới đã xác minh, giữ nguyên vai trò với tài khoản đã có, không thay đổi schema database). Chủ tài khoản cập nhật hồ sơ, đổi mật khẩu và đăng xuất. |
| Phiếu mượn của tôi | Bạn đọc | Gửi yêu cầu từ trang chi tiết sách. Xem trạng thái, hạn trả, lý do từ chối và lịch sử của mình. Hủy phiếu còn chờ duyệt. |
| Đánh giá trên trang sách | Bạn đọc đã trả sách | Chấm từ 1 đến 5 sao, viết nhận xét, sửa hoặc xóa đánh giá của mình. Mỗi bạn đọc có một đánh giá cho mỗi đầu sách. |
| Quản lý kho | Thủ thư (`librarian`) | Thêm, xem, sửa, xóa đầu sách. Quản lý tác giả, thể loại, nhập bản sao theo mã vạch và ghi nhận sách hỏng hoặc mất. Chỉ xóa đầu sách khi các bản sao và lịch sử mượn cho phép. |
| Duyệt mượn và nhận trả | Thủ thư xử lý. Admin được xem lịch sử | Thủ thư chọn bản sao để giao, đặt hạn trả hoặc từ chối kèm lý do. Khi nhận trả, ghi ngày trả và tình trạng bản sao. |
| Kiểm duyệt đánh giá | Thủ thư | Ẩn hoặc hiện đánh giá và ghi lý do. Chỉ đánh giá đang hiển thị mới được tính vào điểm trung bình. |
| Danh sách bạn đọc và quản lý tài khoản | Thủ thư xem danh sách bạn đọc. Admin quản lý tài khoản | Admin tạo tài khoản thủ thư, đổi vai trò, khóa hoặc mở tài khoản. Hệ thống chặn thao tác tự khóa hoặc tự hạ quyền của admin. |
| Thống kê | Thủ thư và admin xem nghiệp vụ. Riêng admin xem thống kê tài khoản | Theo dõi số phiếu chờ duyệt, đang mượn và quá hạn. Admin xem thêm số người dùng theo vai trò và số tài khoản mới. |

## Vòng đời một phiếu mượn

1. **Gửi yêu cầu.** Bạn đọc chọn đầu sách còn bản có thể mượn. Phiếu ở trạng thái `pending`, chưa gán mã bản sao. Mỗi bạn đọc có tối đa 3 phiếu chờ và đang mượn cộng lại. Hệ thống chặn yêu cầu mới khi có sách quá hạn hoặc đã có phiếu chờ/đang mượn cho cùng đầu sách.
2. **Xử lý tại quầy.** Bạn đọc có thể hủy phiếu chờ (`cancelled`). Thủ thư có thể từ chối (`rejected`) hoặc giao một bản còn sẵn của đúng đầu sách. Khi giao, hệ thống cập nhật phiếu thành `borrowing`, lưu hạn trả và chuyển bản sao thành `borrowed` trong cùng một giao dịch.
3. **Nhận trả.** Thủ thư đóng phiếu thành `returned` và cập nhật bản sao thành `available`, `damaged` hoặc `lost`. Phiếu còn đang mượn và đã qua hạn trả được hiển thị là quá hạn.

## Cấu trúc MySQL

| Bảng | Nội dung |
| --- | --- |
| `users` | Tài khoản, mật khẩu đã hash, vai trò và trạng thái khóa. Khách chưa đăng nhập không có bản ghi. |
| `authors`, `categories` | Danh mục tác giả và thể loại dùng chung cho các đầu sách. |
| `books` | Thông tin đầu sách gồm tên, ISBN, tác giả, thể loại, ảnh bìa và mô tả. |
| `book_copies` | Từng cuốn vật lý thuộc một đầu sách, có mã vạch duy nhất và tình trạng riêng. |
| `borrow_records` | Người mượn, đầu sách yêu cầu, bản sao thực giao, người xử lý, hạn trả và ngày trả. |
| `reviews` | Điểm sao, nhận xét, người viết và trạng thái kiểm duyệt của từng đánh giá. |

## Khởi tạo MySQL trên máy cá nhân

### Kết nối và nạp database

Cài MySQL Community Server 8.4 cùng công cụ dòng lệnh `mysql`, rồi khởi động dịch vụ MySQL. Trên Windows, mở **Services**, tìm dịch vụ MySQL đã cài và chọn **Start** nếu dịch vụ đang dừng.

Mở terminal tại thư mục gốc repo và kết nối đến MySQL local. Ví dụ dưới đây dùng cổng mặc định 3306 và tài khoản `root` để khởi tạo. Nhập mật khẩu MySQL của máy khi được hỏi.

```sh
mysql -h 127.0.0.1 -P 3306 -u root -p
```

Trên Windows PowerShell, nếu lệnh `mysql` chưa được thêm vào `PATH`, có thể gọi trực tiếp đường dẫn cài đặt mặc định:

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" -h 127.0.0.1 -P 3306 -u root -p
```

Tại dấu nhắc `mysql>`, chạy hai file theo thứ tự dưới đây. [schema.sql](database/schema.sql) tạo database `library_db` và 7 bảng. [seed.sql](database/seed.sql) nạp dữ liệu demo cho môi trường local.

```sql
SOURCE database/schema.sql
SHOW TABLES;
SOURCE database/seed.sql
SELECT title FROM books ORDER BY title;
```

Trên database mới, seed nạp **8 đầu sách**, **15 bản sao**, ba tài khoản demo và dữ liệu mượn trả gồm phiếu chờ, phiếu quá hạn, phiếu đã trả cùng một đánh giá. Máy đã nạp seed cũ có thể chạy lại để bổ sung danh mục. Sách và mã vạch sẵn có được giữ lại.

| Tài khoản demo | Vai trò | Biến MySQL để đặt hash bcrypt |
| --- | --- | --- |
| `reader@demo.invalid` | Bạn đọc | `@demo_reader_hash` |
| `staff@demo.invalid` | Thủ thư | `@demo_staff_hash` |
| `admin@demo.invalid` | Admin | `@demo_admin_hash` |

Các tài khoản demo mặc định bị khóa trên database mới. Để thử đăng nhập, tạo hash bcrypt từ mật khẩu riêng cho từng vai trò, gán vào biến tương ứng trong cùng phiên MySQL rồi chạy lại `SOURCE database/seed.sql`. Nếu không gán biến, seed giữ cấu hình đăng nhập của tài khoản đã có.

Lệnh `SOURCE` chạy bên trong MySQL CLI. [Hướng dẫn chạy file SQL của MySQL](https://dev.mysql.com/doc/refman/8.4/en/batch-mode.html)

## Chạy API Backend (Node.js + Express)

Cài Node.js và npm. Từ thư mục gốc của repo, cài đặt các gói cho backend:

```sh
cd server
npm ci
```

Tạo file cấu hình môi trường `server/.env` từ mẫu [server/.env.example](server/.env.example):

```powershell
Copy-Item .env.example .env
```

Tạo một chuỗi ngẫu nhiên cho `JWT_SECRET`:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Mở `server/.env` và cập nhật:
- `DB_PASSWORD`: mật khẩu MySQL local của máy.
- `JWT_SECRET`: dán chuỗi ngẫu nhiên vừa tạo.
- `GOOGLE_CLIENT_ID` *(tùy chọn)*: Web Client ID nếu bật đăng nhập bằng Google.

Khởi chạy server ở chế độ phát triển (lắng nghe tại `http://localhost:3000`):

```sh
npm run dev
```

Chạy bộ kiểm thử API (Node test runner):

```sh
npm test
```

### Các REST API đã triển khai (`server/`)

| Method & Endpoint | Quyền | Mô tả |
| --- | --- | --- |
| `GET /api/health` | Công khai | Kiểm tra trạng thái hoạt động của API. |
| `POST /api/auth/register` | Khách | Gửi OTP đăng ký và trả về phiên chờ xác thực. |
| `POST /api/auth/login` | Khách | Đăng nhập bằng email/mật khẩu, trả về JWT và thông tin tài khoản. |
| `POST /api/auth/google` | Khách | Xác thực Google ID token (`credential`), tự tạo `member` mới hoặc giữ vai trò sẵn có. |
| `POST /api/auth/logout` | Công khai | Đăng xuất phiên làm việc. |
| `GET /api/auth/me` | Đã đăng nhập | Lấy thông tin người dùng hiện tại từ Bearer JWT. |
| `GET /api/books` | Công khai | Tìm theo tên/tác giả/ISBN (`search`), lọc `category_id`, `availability` (`available`/`out`) và sắp xếp (`sort`). |
| `GET /api/books/:id` | Công khai / Tùy chọn JWT | Chi tiết đầu sách, số bản còn, điểm trung bình, đánh giá hiển thị; kèm bản sao cho thủ thư/admin hoặc ngữ cảnh mượn trả cho bạn đọc. |
| `GET /api/categories` | Công khai | Danh sách thể loại và số đầu sách thuộc từng thể loại. |
| `GET /api/authors` | Công khai | Danh sách tác giả và số đầu sách. |

### Xác thực email khi đăng ký

Trong `server/.env`, đặt `GMAIL_USER` là địa chỉ Gmail gửi thư và `GMAIL_APP_PASSWORD` là mật khẩu ứng dụng của tài khoản đó. Khởi động lại backend sau khi cấu hình.

`POST /api/auth/register` gửi mã 6 số và trả về mã phiên xác thực. Người dùng có 3 phút để nhập OTP. Khi hết hạn, nút **Gửi lại mã** tạo phiên mới. API chỉ ghi vào bảng `users` khi `POST /api/auth/register/verify` xác thực thành công. Nút **Thoát** hủy phiên qua `POST /api/auth/register/cancel`.

Backend hiện chạy một tiến trình và giữ yêu cầu chờ trong RAM. Khởi động lại backend sẽ xóa các yêu cầu này. Nếu triển khai nhiều tiến trình, cần dùng kho dùng chung có thời hạn như Redis hoặc một bảng MySQL cho yêu cầu chờ.

## Chạy giao diện React

Từ thư mục gốc của repo, cài đặt các gói cho frontend:

```sh
cd client
npm ci
```

Tạo file `client/.env` từ [client/.env.example](client/.env.example). Frontend lấy dữ liệu qua API Node.js. Đặt `VITE_API_BASE_URL=/api` để dùng proxy Vite, hoặc điền URL API của backend. Khởi động MySQL và backend trước khi mở giao diện.
Khởi chạy giao diện:

```sh
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal (mặc định `http://localhost:5173`). Lưu ý: mỗi lần thay đổi file `.env` ở `client/` hoặc `server/`, cần khởi động lại `npm run dev` để nạp cấu hình mới.

## Cấu hình đăng nhập bằng Google (tùy chọn)

Tính năng sử dụng **Google Identity Services (ID Token)** và xác minh phía server bằng `google-auth-library` mà không cần chỉnh sửa bảng `users` trong MySQL:

1. Truy cập [Google Cloud Console — Credentials](https://console.cloud.google.com/apis/credentials), tạo **OAuth 2.0 Client ID** loại **Web application**.
2. Trong mục **Authorized JavaScript origins**, thêm đúng origin đang chạy frontend (ví dụ `http://localhost:5173` hoặc `http://127.0.0.1:5173`).
3. Sao chép **Client ID** vừa tạo và điền cùng một giá trị vào:
   - `GOOGLE_CLIENT_ID` trong `server/.env`
   - `VITE_GOOGLE_CLIENT_ID` trong `client/.env`
4. Khởi động lại cả `server/` và `client/` (`npm run dev`), sau đó tải lại trang `/login` hoặc `/register` để sử dụng nút **Tiếp tục với Google**.
