# Hướng dẫn triển khai Library Management

## Kiến trúc

```mermaid
flowchart LR
    A["Trình duyệt · React, React Router, Vite"] -->|REST JSON| B["Node.js · Express"]
    B -->|mysql2| C[("MySQL")]
    B -->|SMTP| D["Gmail OTP"]
    B -->|Xác minh ID token| E["Google Identity"]
    B -->|Trợ lý Bookie| F["Gemini API"]
```

## Các bước xây dựng

1. **Thiết kế dữ liệu.** Định nghĩa vai trò người dùng, phân biệt đầu sách và bản sao, liên kết phiếu mượn và đánh giá bằng khóa ngoại. Viết [schema](database/schema.sql) và [dữ liệu mẫu](database/seed.sql).
2. **Khởi tạo API.** Thiết lập Express, CORS, đọc biến môi trường, tạo pool MySQL và endpoint `GET /api/health`. Tách HTTP handler, nghiệp vụ và truy vấn dữ liệu. Middleware lỗi trả thông báo thống nhất.
3. **Xác thực và phân quyền.** Dùng bcryptjs để hash mật khẩu, JWT để xác thực request và middleware để giới hạn quyền theo vai trò. Tích hợp Nodemailer cho OTP và Google Identity cho đăng nhập Google.
4. **Xây dựng danh mục và nghiệp vụ thư viện.** Tạo REST API tra cứu, CRUD danh mục, quản lý bản sao, đánh giá, thống kê và tài khoản. Luồng duyệt, giao và trả sách dùng transaction để cập nhật phiếu và bản sao cùng nhau.
5. **Kết nối frontend.** Dùng React Router cho trang công khai và trang theo vai trò. Các lớp service gọi REST API. AuthContext quản lý phiên đăng nhập, ToastContext hiển thị phản hồi thao tác.
6. **Tích hợp và kiểm tra.** Kết nối Bookie với Gemini ở backend. Chạy test API, build frontend và kiểm tra luồng thực tế với MySQL bằng [kịch bản demo](docs/DEMO.md).

## Vị trí mã nguồn

| Lớp | Thư mục |
| --- | --- |
| Trang, component, định tuyến và trạng thái đăng nhập | `client/src/pages`, `client/src/components`, `client/src/App.jsx`, `client/src/context` |
| HTTP client và lời gọi API | `client/src/services` |
| Route, controller, middleware | `server/src/routes`, `server/src/controllers`, `server/src/middlewares` |
| Nghiệp vụ, truy vấn và cấu hình | `server/src/services`, `server/src/models`, `server/src/config` |
| Schema, seed và kiểm thử | `database`, `server/tests` |

## Các nhóm endpoint

Các đường dẫn dưới đây có tiền tố `/api`.

| Nghiệp vụ | Endpoint |
| --- | --- |
| Xác thực | `POST /auth/register`, `POST /auth/register/verify`, `POST /auth/register/cancel`, `POST /auth/login`, `POST /auth/google`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/profile`, `PATCH /auth/password` |
| Danh mục | `GET /books`, `GET /books/:id`, `GET /authors`, `GET /categories`. Thủ thư dùng POST trên collection và PUT/DELETE trên từng ID. |
| Bản sao | `GET /copies`, `GET /books/:id/copies`, `POST /books/:id/copies`, `PATCH /copies/:id` |
| Phiếu mượn | `POST /borrows`, `GET /borrows/me`, `GET /borrows`, `PATCH /borrows/:id/{cancel,approve,reject,pickup,return}` |
| Đánh giá | `GET /reviews`, `POST /books/:id/reviews`, `PUT /reviews/:id`, `DELETE /reviews/:id`, `PATCH /reviews/:id/moderate` |
| Tài khoản và thống kê | `GET /users`, `POST /users`, `PATCH /users/:id/role`, `PATCH /users/:id/status`, `GET /stats/overview` |
| Bookie | `POST /reading-assistant` |

## Chạy và xác minh

- Khởi tạo cơ sở dữ liệu, cấu hình môi trường và khởi động hai ứng dụng theo [hướng dẫn cài đặt](docs/SETUP.md).
- Chạy `npm test` trong `server/`. Bộ test tích hợp MySQL mặc định được bỏ qua. Để bật, dùng một database phát triển đã nạp schema và đặt `$env:LIBRARY_MYSQL_TESTS = '1'` trong PowerShell trước khi chạy test.
- Chạy `npm run build` trong `client/`. Vite xuất frontend vào `client/dist`.
