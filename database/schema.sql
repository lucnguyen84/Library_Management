-- MySQL 8.4
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS library_db CHARACTER SET utf8mb4;
USE library_db;

-- BEGIN FRESH SCHEMA
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role ENUM('member','librarian','admin') NOT NULL DEFAULT 'member',
    status ENUM('active','locked') NOT NULL DEFAULT 'active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS authors (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    bio TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS books (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    isbn VARCHAR(20) UNIQUE,
    author_id INT NOT NULL,
    category_id INT NOT NULL,
    publisher VARCHAR(100),
    publish_year INT,
    description TEXT,
    cover_url VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (author_id) REFERENCES authors(id),
    FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS book_copies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    barcode VARCHAR(50) NOT NULL UNIQUE,
    status ENUM('available','borrowed','damaged','lost','reserved') NOT NULL DEFAULT 'available',
    condition_note VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE (book_id, id),
    FOREIGN KEY (book_id) REFERENCES books(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS borrow_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    book_id INT NOT NULL,
    copy_id INT,
    status ENUM('pending','borrowing','returned','rejected','cancelled','reserved') NOT NULL DEFAULT 'pending',
    request_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    pickup_date DATE,
    reader_note VARCHAR(500),
    hold_until DATETIME,
    received_at DATETIME,
    pickup_phone VARCHAR(20),
    pickup_address VARCHAR(255),
    approved_date DATETIME,
    due_date DATE,
    return_date DATETIME,
    reject_reason VARCHAR(255),
    processed_by INT,
    -- Completed loans release the copy and the member/title pair for future loans.
    active_copy_id INT GENERATED ALWAYS AS
        (CASE WHEN status IN ('reserved','borrowing') THEN copy_id END) STORED,
    active_book_id INT GENERATED ALWAYS AS
        (CASE WHEN status IN ('pending','reserved','borrowing') THEN book_id END) STORED,
    UNIQUE (active_copy_id),
    UNIQUE (user_id, active_book_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (book_id) REFERENCES books(id),
    FOREIGN KEY (book_id, copy_id) REFERENCES book_copies(book_id, id),
    FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
    CHECK (
        (status = 'reserved' AND copy_id IS NOT NULL AND approved_date IS NOT NULL AND due_date IS NULL AND hold_until IS NOT NULL)
        OR (status IN ('borrowing','returned') AND copy_id IS NOT NULL
            AND approved_date IS NOT NULL AND due_date IS NOT NULL)
        OR (status IN ('pending','rejected','cancelled') AND copy_id IS NULL
            AND approved_date IS NULL AND due_date IS NULL)
    ),
    CHECK ((status = 'returned') = (return_date IS NOT NULL)),
    CHECK (status <> 'rejected' OR (reject_reason IS NOT NULL AND CHAR_LENGTH(TRIM(reject_reason)) > 0)),
    CHECK (approved_date >= request_date),
    CHECK (due_date >= DATE(approved_date)),
    CHECK (return_date >= approved_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    book_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    status ENUM('visible','hidden') NOT NULL DEFAULT 'visible',
    moderated_by INT,
    moderation_reason VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE (user_id, book_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
    FOREIGN KEY (moderated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- END FRESH SCHEMA
-- Upgrade existing pre-reservation tables when this schema is run again.
SET @pickup_schema_sql = IF(EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_TYPE NOT LIKE '%reserved%' AND TABLE_NAME = 'book_copies' AND COLUMN_NAME = 'status'
), 'ALTER TABLE book_copies MODIFY status ENUM(''available'',''borrowed'',''damaged'',''lost'',''reserved'') NOT NULL DEFAULT ''available''', 'DO 0');
PREPARE pickup_schema_change FROM @pickup_schema_sql;
EXECUTE pickup_schema_change;
DEALLOCATE PREPARE pickup_schema_change;

SET @pickup_schema_sql = IF(EXISTS (
    SELECT 1 FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND COLUMN_TYPE NOT LIKE '%reserved%' AND TABLE_NAME = 'borrow_records' AND COLUMN_NAME = 'status'
), 'ALTER TABLE borrow_records
    DROP CHECK borrow_records_chk_1,
    DROP CHECK borrow_records_chk_2,
    DROP CHECK borrow_records_chk_3,
    MODIFY status ENUM(''pending'',''borrowing'',''returned'',''rejected'',''cancelled'',''reserved'') NOT NULL DEFAULT ''pending'',
    ADD hold_until DATETIME,
    ADD received_at DATETIME,
    ADD pickup_phone VARCHAR(20),
    ADD pickup_address VARCHAR(255),
    MODIFY active_copy_id INT GENERATED ALWAYS AS
        (CASE WHEN status IN (''reserved'',''borrowing'') THEN copy_id END) STORED,
    MODIFY active_book_id INT GENERATED ALWAYS AS
        (CASE WHEN status IN (''pending'',''reserved'',''borrowing'') THEN book_id END) STORED,
    ADD CONSTRAINT chk_loan_state CHECK (
        (status = ''reserved'' AND copy_id IS NOT NULL AND approved_date IS NOT NULL AND due_date IS NULL AND hold_until IS NOT NULL)
        OR (status IN (''borrowing'',''returned'') AND copy_id IS NOT NULL AND approved_date IS NOT NULL AND due_date IS NOT NULL)
        OR (status IN (''pending'',''rejected'',''cancelled'') AND copy_id IS NULL AND approved_date IS NULL AND due_date IS NULL)
    ),
    ADD CONSTRAINT chk_return_date CHECK ((status = ''returned'') = (return_date IS NOT NULL)),
    ADD CONSTRAINT chk_rejection CHECK (status <> ''rejected'' OR (reject_reason IS NOT NULL AND CHAR_LENGTH(TRIM(reject_reason)) > 0))', 'DO 0');
PREPARE pickup_schema_change FROM @pickup_schema_sql;
EXECUTE pickup_schema_change;
DEALLOCATE PREPARE pickup_schema_change;
