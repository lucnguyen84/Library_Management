# link source

https://github.com/lucnguyen84/Library_Management.git

## Library Management

Ứng dụng web quản lý thư viện với React/Vite, Node.js/Express và MySQL.

### Chạy local

Yêu cầu Node.js từ phiên bản 22, npm và MySQL 8.x. Trong MySQL CLI, chạy `SOURCE` với đường dẫn tuyệt đối đến `database/schema.sql`, sau đó đến `database/seed.sql`. Tạo `server/.env` và `client/.env` từ hai file `.env.example`. Điền cấu hình MySQL và tạo `JWT_SECRET` riêng cho backend. Xem [hướng dẫn cài đặt đầy đủ](docs/SETUP.md) để chuẩn bị tài khoản demo và cấu hình Gmail OTP, Google hoặc Bookie.

Mở hai terminal từ thư mục gốc:

```powershell
cd server
npm ci
npm run dev
```

```powershell
cd client
npm ci
npm run dev
```

Mở [giao diện](http://localhost:5173) và kiểm tra [API health](http://localhost:3000/api/health).

#### Tài liệu bàn giao

| Nội dung | Tệp |
| --- | --- |
| Phạm vi và quy tắc nghiệp vụ | [Đặc tả chức năng](FUNCTIONAL_SPECIFICATION.md) |
| Kiến trúc, bước xây dựng và API | [Hướng dẫn triển khai](IMPLEMENTATION_GUIDE.md) |
| Quan hệ dữ liệu | [ERD](docs/ERD.md) · [Schema SQL](database/schema.sql) |
| Cài đặt và cấu hình | [Setup](docs/SETUP.md) · [Backend env](server/.env.example) · [Frontend env](client/.env.example) |
| Trình bày | [PowerPoint](docs/SLIDES.pptx) · [Kịch bản demo](docs/DEMO.md) |
| Đề bài | [Yêu cầu dự án](MOCK_PROJECT_REQUIREMENTS.md) |
