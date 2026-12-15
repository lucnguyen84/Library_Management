# Library Management

Ứng dụng quản lý thư viện gồm giao diện React/Vite, API Node.js/Express và cơ sở dữ liệu MySQL.

## Tài liệu

- [Triển khai Vercel, Render và MySQL](docs/DEPLOY.md)

- [Tổng quan dự án và cấu trúc thư mục](docs/README.md)
- [Hướng dẫn cài đặt và chạy local](docs/SETUP.md)
- [Đặc tả chức năng](FUNCTIONAL_SPECIFICATION.md)
- [Yêu cầu dự án](MOCK_PROJECT_REQUIREMENTS.md)
- [Hướng dẫn triển khai](IMPLEMENTATION_GUIDE.md)

## Bắt đầu nhanh

Yêu cầu: Node.js/npm, MySQL 8.x và MySQL CLI. Tạo database bằng `database/schema.sql`, cấu hình `server/.env` và `client/.env` theo các file `.env.example`, sau đó mở hai terminal:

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

Mở http://localhost:5173. Hướng dẫn đầy đủ, bao gồm khởi tạo MySQL và xử lý lỗi thường gặp, nằm trong [docs/SETUP.md](docs/SETUP.md).
