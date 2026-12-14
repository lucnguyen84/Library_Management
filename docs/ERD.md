# Sơ đồ dữ liệu Library Management

```mermaid
erDiagram
    AUTHORS ||--o{ BOOKS : viet
    CATEGORIES ||--o{ BOOKS : phan_loai
    BOOKS ||--o{ BOOK_COPIES : co
    USERS ||--o{ BORROW_RECORDS : gui
    BOOKS ||--o{ BORROW_RECORDS : duoc_yeu_cau
    BOOK_COPIES |o--o{ BORROW_RECORDS : duoc_cap
    USERS |o--o{ BORROW_RECORDS : xu_ly
    USERS ||--o{ REVIEWS : viet
    USERS |o--o{ REVIEWS : kiem_duyet
    BOOKS ||--o{ REVIEWS : nhan
    USERS {
        int id PK
        varchar email UK
        varchar password_hash
        enum role
        enum status
    }
    AUTHORS {
        int id PK
        varchar name
    }
    CATEGORIES {
        int id PK
        varchar name UK
    }
    BOOKS {
        int id PK
        int author_id FK
        int category_id FK
        varchar title
        varchar isbn UK
    }
    BOOK_COPIES {
        int id PK
        int book_id FK
        varchar barcode UK
        enum status
    }
    BORROW_RECORDS {
        int id PK
        int user_id FK
        int book_id FK
        int copy_id FK
        int processed_by FK
        enum status
        date pickup_date
        date due_date
    }
    REVIEWS {
        int id PK
        int user_id FK
        int book_id FK
        int moderated_by FK
        int rating
        enum status
    }
```

- `borrow_records.copy_id` được gán khi thủ thư duyệt. Khóa ngoại ghép `(book_id, copy_id)` bảo đảm bản sao thuộc đúng đầu sách.
- `processed_by` và `moderated_by` lưu người xử lý khi có.
- Khóa duy nhất `(user_id, book_id)` trên đánh giá giới hạn mỗi bạn đọc một đánh giá cho mỗi đầu sách.

[Xem schema đầy đủ](../database/schema.sql)
