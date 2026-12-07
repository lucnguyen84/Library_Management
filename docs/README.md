# Tài liệu dự án

## Mục đích

Library Management là ứng dụng web quản lý và tra cứu thư viện. Repo hiện có giao diện React, API Express, schema/seed MySQL và các bài kiểm thử API. Phạm vi API hiện triển khai gồm xác thực, danh mục sách/tác giả/thể loại và một số API đọc nghiệp vụ; không nên hiểu toàn bộ màn hình trong đặc tả là đã có API hoàn chỉnh.

## Cấu trúc thư mục

```text
.
├── client/                 # React 18, React Router, Vite
│   └── src/
│       ├── components/     # Thành phần giao diện dùng lại
│       ├── context/        # Trạng thái đăng nhập và thông báo
│       ├── pages/          # Các trang giao diện
│       ├── services/       # Gọi API từ frontend
│       ├── styles/         # CSS và design tokens
│       └── utils/          # Hàm định dạng/kiểm tra dữ liệu
├── server/                 # Node.js ES modules, Express, MySQL
│   ├── src/
│   │   ├── config/         # Đọc cấu hình và kết nối DB
│   │   ├── controllers/    # Điều phối request/response
│   │   ├── middlewares/    # Xác thực JWT, xử lý lỗi
│   │   ├── models/         # Truy vấn MySQL
│   │   ├── routes/         # Khai báo endpoint
│   │   ├── services/       # Logic xác thực và danh mục
│   │   └── utils/          # JWT, Google token, validation
│   └── tests/              # Kiểm thử bằng Node test runner
├── database/
│   ├── schema.sql          # Tạo database và bảng
│   └── seed.sql            # Dữ liệu mẫu
├── docs/                   # Tài liệu dự án
└── *.md                    # Đặc tả và tài liệu yêu cầu/triển khai
```

## Luồng hoạt động

1. Trình duyệt tải ứng dụng Vite ở cổng `5173`.
2. Frontend gọi REST API. Mặc định `client/.env.example` trỏ tới `http://localhost:3000/api`; Vite cũng cấu hình proxy `/api` tới `http://localhost:3000`.
3. Express ở cổng `3000` đọc cấu hình từ `server/.env`, kết nối MySQL `library_db`, rồi xử lý API.
4. MySQL lưu tài khoản, sách, bản sao, phiếu mượn và đánh giá theo schema.

## API hiện có

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/books`, `GET /api/books/:id`
- `GET /api/categories`, `GET /api/authors`
- Các route đọc thư viện được khai báo ở `server/src/routes/libraryReadRoutes.js`.

Xem route/controller trong `server/src/routes/` để biết chính xác phương thức, quyền truy cập và payload hiện hành. Một số trang frontend và bảng DB có thể đại diện cho phạm vi dự kiến trong đặc tả, dù API ghi/cập nhật tương ứng chưa được triển khai.

## Tài liệu liên quan

- [Cài đặt và chạy local](SETUP.md)
- [Đặc tả chức năng](../FUNCTIONAL_SPECIFICATION.md)
- [Yêu cầu dự án](../MOCK_PROJECT_REQUIREMENTS.md)
- [Hướng dẫn triển khai](../IMPLEMENTATION_GUIDE.md)
