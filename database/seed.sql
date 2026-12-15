-- Có thể nạp cấu hình đăng nhập demo riêng từ database/.env.demo.sql trên máy local.
-- One transaction: repeat imports skip the fixture once its unique member email exists.
SET NAMES utf8mb4;
USE library_db;

DROP PROCEDURE IF EXISTS seed_library_demo;
DELIMITER //
CREATE PROCEDURE seed_library_demo()
seed: BEGIN
    DECLARE reader_id, staff_id, literature_id, science_id INT;
    DECLARE first_author, second_author, first_book, second_book, loan_copy INT;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    START TRANSACTION;
    -- Create the local demo administrator even when an older seed was imported.
    IF NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@demo.invalid') THEN
        INSERT INTO users (full_name, email, password_hash, role, status)
        VALUES ('Quản trị viên mẫu', 'admin@demo.invalid',
                COALESCE(@demo_admin_hash, '!'), 'admin',
                IF(@demo_admin_hash IS NULL, 'locked', 'active'));
    END IF;

    IF EXISTS (SELECT 1 FROM users WHERE email = 'reader@demo.invalid') THEN
        COMMIT;
        LEAVE seed;
    END IF;

    -- Historical demo accounts are locked. The application creates live accounts.
    INSERT INTO users (full_name, email, password_hash, phone, role, status)
    VALUES ('Bạn đọc mẫu', 'reader@demo.invalid', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '0912345678', 'member', 'locked');
    SET reader_id = LAST_INSERT_ID();
    INSERT INTO users (full_name, email, password_hash, role, status)
    VALUES ('Thủ thư mẫu', 'staff@demo.invalid', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'librarian', 'locked');
    SET staff_id = LAST_INSERT_ID();

    INSERT INTO categories (name) VALUES ('Văn học');
    SET literature_id = LAST_INSERT_ID();
    INSERT INTO categories (name) VALUES ('Khoa học');
    SET science_id = LAST_INSERT_ID();

    INSERT INTO authors (name) VALUES ('Tô Hoài');
    SET first_author = LAST_INSERT_ID();
    INSERT INTO authors (name) VALUES ('Stephen Hawking');
    SET second_author = LAST_INSERT_ID();

    INSERT INTO books (title, author_id, category_id) VALUES ('Dế Mèn phiêu lưu ký', first_author, literature_id);
    SET first_book = LAST_INSERT_ID();
    INSERT INTO books (title, author_id, category_id) VALUES ('Lược sử thời gian', second_author, science_id);
    SET second_book = LAST_INSERT_ID();

    INSERT INTO book_copies (book_id, barcode) VALUES (first_book, 'VH-001');
    SET loan_copy = LAST_INSERT_ID();
    INSERT INTO book_copies (book_id, barcode) VALUES (first_book, 'VH-002'), (second_book, 'KH-001');

    INSERT INTO borrow_records (user_id, book_id, copy_id, status, request_date, approved_date, due_date, return_date, processed_by)
    VALUES (reader_id, first_book, loan_copy, 'returned', NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 9 DAY,
            CURRENT_DATE - INTERVAL 2 DAY, NOW() - INTERVAL 3 DAY, staff_id);
    INSERT INTO reviews (user_id, book_id, rating, comment)
    VALUES (reader_id, first_book, 5, 'Câu chuyện dễ đọc và giàu hình ảnh.');
    COMMIT;
END//
DELIMITER ;
CALL seed_library_demo();
DROP PROCEDURE seed_library_demo;

-- Extend the original seed on both new and existing installations.
DROP PROCEDURE IF EXISTS seed_library_catalog;
DELIMITER //
CREATE PROCEDURE seed_library_catalog()
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    START TRANSACTION;

    -- BEGIN PRODUCTION CATALOG
    INSERT INTO categories(name, description) SELECT 'Văn học', 'Tiểu thuyết, truyện ngắn, văn học Việt Nam và thế giới.' WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Văn học');

    INSERT INTO categories(name, description) SELECT 'Khoa học', 'Vật lý, thiên văn, sinh học và khoa học thường thức.' WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Khoa học');

    INSERT INTO categories(name, description) SELECT 'Công nghệ', 'Kỹ thuật phần mềm, thuật toán và khoa học máy tính.' WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Công nghệ');

    INSERT INTO categories(name, description) SELECT 'Lịch sử', 'Lịch sử Việt Nam, văn minh nhân loại và khảo cứu.' WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Lịch sử');

    INSERT INTO categories(name, description) SELECT 'Kinh tế & Kỹ năng', 'Tư duy hệ thống, quản trị và kinh tế học hành vi.' WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Kinh tế & Kỹ năng');

    INSERT INTO authors(name, bio) SELECT 'Tô Hoài', 'Nhà văn lớn của văn học hiện đại Việt Nam, tác giả Dế Mèn phiêu lưu ký.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Tô Hoài');

    INSERT INTO authors(name, bio) SELECT 'Stephen Hawking', 'Nhà vật lý lý thuyết và vũ trụ học người Anh, tác giả Lược sử thời gian.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Stephen Hawking');

    INSERT INTO authors(name, bio) SELECT 'Nguyễn Nhật Ánh', 'Nhà văn Việt Nam nổi tiếng với các tác phẩm dành cho tuổi thơ và thanh thiếu niên.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Nguyễn Nhật Ánh');

    INSERT INTO authors(name, bio) SELECT 'Robert C. Martin', 'Kỹ sư phần mềm và tác giả các cuốn sách kinh điển về mã nguồn sạch và kiến trúc.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Robert C. Martin');

    INSERT INTO authors(name, bio) SELECT 'Yuval Noah Harari', 'Nhà sử học và giáo sư Đại học Hebrew, tác giả bộ sách Sapiens.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Yuval Noah Harari');

    INSERT INTO authors(name, bio) SELECT 'Daniel Kahneman', 'Nhà tâm lý học đoạt giải Nobel Kinh tế năm 2002 về khoa học ra quyết định.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Daniel Kahneman');

    INSERT INTO authors(name, bio) SELECT 'Nam Cao', 'Nhà văn hiện thực xuất sắc của văn học Việt Nam giai đoạn 1930–1945.' WHERE NOT EXISTS (SELECT 1 FROM authors WHERE name = 'Nam Cao');

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Dế Mèn phiêu lưu ký', '978-604-2-11201-7', a.id, c.id, 'NXB Kim Đồng', 2020, 'Tác phẩm văn học thiếu nhi kinh điển kể về hành trình trưởng thành, những bài học đường đời và khát vọng hòa bình của chú Dế Mèn qua thế giới loài vật sống động.', NULL
    FROM authors a JOIN categories c ON c.name = 'Văn học'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Tô Hoài')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-2-11201-7' OR (b.title = 'Dế Mèn phiêu lưu ký' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Lược sử thời gian', '978-604-1-15420-3', a.id, c.id, 'NXB Trẻ', 2019, 'Cuốn sách khoa học phổ thông nổi tiếng giải thích các khái niệm về Big Bang, lỗ đen, không-thời gian và bản chất của vũ trụ bằng ngôn ngữ dễ tiếp cận.', NULL
    FROM authors a JOIN categories c ON c.name = 'Khoa học'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Stephen Hawking')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-1-15420-3' OR (b.title = 'Lược sử thời gian' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Cho tôi xin một vé đi tuổi thơ', '978-604-1-09872-1', a.id, c.id, 'NXB Trẻ', 2018, 'Những trang viết trong trẻo, dí dỏm đưa người đọc trở về thế giới tuổi thơ đầy trí tưởng tượng của cu Mùi và những người bạn nhỏ.', NULL
    FROM authors a JOIN categories c ON c.name = 'Văn học'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Nguyễn Nhật Ánh')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-1-09872-1' OR (b.title = 'Cho tôi xin một vé đi tuổi thơ' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi', '978-0-13-235088-4', a.id, c.id, 'Prentice Hall / NXB Dân Trí', 2021, 'Hệ thống nguyên tắc, ví dụ thực tế và kỹ thuật tái cấu trúc giúp viết mã nguồn dễ đọc, dễ kiểm thử và bền vững khi làm việc theo nhóm.', NULL
    FROM authors a JOIN categories c ON c.name = 'Công nghệ'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Robert C. Martin')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-0-13-235088-4' OR (b.title = 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Sapiens: Lược sử loài người', '978-604-9-22410-9', a.id, c.id, 'NXB Tri Thức', 2021, 'Góc nhìn bao quát về lịch sử tiến hóa của loài Homo sapiens từ cuộc Cách mạng Nhận thức, Nông nghiệp đến Khoa học hiện đại.', NULL
    FROM authors a JOIN categories c ON c.name = 'Lịch sử'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Yuval Noah Harari')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-9-22410-9' OR (b.title = 'Sapiens: Lược sử loài người' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Tư duy nhanh và chậm', '978-604-5-89012-4', a.id, c.id, 'NXB Thế Giới', 2022, 'Khám phá hai hệ thống vận hành của bộ não con người — trực giác nhanh và phân tích chậm — cùng các thiên kiến nhận thức ảnh hưởng đến quyết định hàng ngày.', NULL
    FROM authors a JOIN categories c ON c.name = 'Kinh tế & Kỹ năng'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Daniel Kahneman')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-5-89012-4' OR (b.title = 'Tư duy nhanh và chậm' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Chí Phèo và tuyển tập truyện ngắn', '978-604-0-25891-0', a.id, c.id, 'NXB Văn Học', 2017, 'Tuyển tập những truyện ngắn hiện thực sâu sắc nhất của Nam Cao phản ánh thân phận con người và bi kịch bị tha hóa trước năm 1945.', NULL
    FROM authors a JOIN categories c ON c.name = 'Văn học'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Nam Cao')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-604-0-25891-0' OR (b.title = 'Chí Phèo và tuyển tập truyện ngắn' AND b.author_id = a.id));

    INSERT INTO books(title, isbn, author_id, category_id, publisher, publish_year, description, cover_url)
    SELECT 'Clean Architecture — Kiến trúc phần mềm sạch', '978-0-13-449416-6', a.id, c.id, 'Pearson / NXB Công Thương', 2023, 'Hướng dẫn tổ chức ranh giới mô-đun, nguyên lý SOLID và tách biệt nghiệp vụ khỏi cơ sở dữ liệu cũng như giao diện người dùng.', NULL
    FROM authors a JOIN categories c ON c.name = 'Công nghệ'
    WHERE a.id = (SELECT MIN(id) FROM authors WHERE name = 'Robert C. Martin')
      AND NOT EXISTS (SELECT 1 FROM books b WHERE b.isbn = '978-0-13-449416-6' OR (b.title = 'Clean Architecture — Kiến trúc phần mềm sạch' AND b.author_id = a.id));

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'VH-001', 'available', 'Bìa còn mới, đầy đủ trang'
    FROM books b WHERE b.title = 'Dế Mèn phiêu lưu ký'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'VH-001')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'VH-002', 'available', 'Bản tái bản 2020'
    FROM books b WHERE b.title = 'Dế Mèn phiêu lưu ký'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'VH-002')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'KH-001', 'available', NULL
    FROM books b WHERE b.title = 'Lược sử thời gian'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'KH-001')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'KH-002', 'available', 'Tình trạng tốt'
    FROM books b WHERE b.title = 'Lược sử thời gian'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'KH-002')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'VH-003', 'available', 'Sách mới nhập'
    FROM books b WHERE b.title = 'Cho tôi xin một vé đi tuổi thơ'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'VH-003')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'VH-004', 'damaged', 'Rách nhẹ gáy sách, chờ đóng lại'
    FROM books b WHERE b.title = 'Cho tôi xin một vé đi tuổi thơ'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'VH-004')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'CN-001', 'available', NULL
    FROM books b WHERE b.title = 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'CN-001')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'CN-002', 'available', 'Tình trạng tốt'
    FROM books b WHERE b.title = 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'CN-002')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'CN-003', 'available', 'Bản bìa mềm'
    FROM books b WHERE b.title = 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'CN-003')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'LS-001', 'available', 'Bìa cứng, nguyên vẹn'
    FROM books b WHERE b.title = 'Sapiens: Lược sử loài người'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'LS-001')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'LS-002', 'available', 'Tình trạng tốt'
    FROM books b WHERE b.title = 'Sapiens: Lược sử loài người'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'LS-002')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'KT-001', 'available', 'Bản in 2022'
    FROM books b WHERE b.title = 'Tư duy nhanh và chậm'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'KT-001')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'KT-002', 'lost', 'Bạn đọc báo mất kỳ trước'
    FROM books b WHERE b.title = 'Tư duy nhanh và chậm'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'KT-002')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'VH-005', 'available', 'Tình trạng tốt'
    FROM books b WHERE b.title = 'Chí Phèo và tuyển tập truyện ngắn'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'VH-005')
    HAVING COUNT(*) > 0;

    INSERT INTO book_copies(book_id, barcode, status, condition_note)
    SELECT MIN(b.id), 'CN-004', 'available', 'Sách mới nhập kho'
    FROM books b WHERE b.title = 'Clean Architecture — Kiến trúc phần mềm sạch'
      AND NOT EXISTS (SELECT 1 FROM book_copies WHERE barcode = 'CN-004')
    HAVING COUNT(*) > 0;

    -- END PRODUCTION CATALOG
    -- Optional local credentials are provided as session variables.
    UPDATE users SET password_hash = @demo_reader_hash, status = 'active', phone = COALESCE(phone, '0912345678')
    WHERE email = 'reader@demo.invalid' AND role = 'member' AND @demo_reader_hash IS NOT NULL;
    UPDATE users SET password_hash = @demo_staff_hash, status = 'active'
    WHERE email = 'staff@demo.invalid' AND role = 'librarian' AND @demo_staff_hash IS NOT NULL;
    UPDATE users SET password_hash = @demo_admin_hash, status = 'active'
    WHERE email = 'admin@demo.invalid' AND role = 'admin' AND @demo_admin_hash IS NOT NULL;

    -- Pending and overdue loans for testing the reader, queue and statistics screens.
    INSERT INTO borrow_records(user_id, book_id, status)
    SELECT u.id, c.book_id, 'pending'
    FROM users u JOIN book_copies c ON c.barcode = 'VH-003' AND c.status = 'available'
    WHERE u.email = 'reader@demo.invalid'
      AND NOT EXISTS (SELECT 1 FROM borrow_records r WHERE r.user_id = u.id AND r.book_id = c.book_id);

    INSERT INTO borrow_records(user_id, book_id, copy_id, status, request_date, approved_date, due_date, processed_by)
    SELECT u.id, c.book_id, c.id, 'borrowing', NOW() - INTERVAL 12 DAY, NOW() - INTERVAL 11 DAY, CURRENT_DATE - INTERVAL 2 DAY, s.id
    FROM users u JOIN users s ON s.email = 'staff@demo.invalid'
    JOIN book_copies c ON c.barcode = 'CN-001' AND c.status = 'available'
    WHERE u.email = 'reader@demo.invalid'
      AND NOT EXISTS (SELECT 1 FROM borrow_records r WHERE r.user_id = u.id AND r.book_id = c.book_id)
      AND NOT EXISTS (SELECT 1 FROM borrow_records r WHERE r.copy_id = c.id AND r.status = 'borrowing');
    IF ROW_COUNT() > 0 THEN
        UPDATE book_copies SET status = 'borrowed' WHERE barcode = 'CN-001';
    END IF;

    COMMIT;
END//
DELIMITER ;
CALL seed_library_catalog();
DROP PROCEDURE seed_library_catalog;

-- BEGIN EXTENDED CATALOG
-- Danh mục đọc mở rộng. Mã kho cố định giúp nhập lại mà không tạo thêm bản sao.
CREATE TEMPORARY TABLE seed_reading_list (
    stock_code VARCHAR(40) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author_name VARCHAR(100) NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    synopsis TEXT NOT NULL
) DEFAULT CHARSET=utf8mb4;

INSERT INTO seed_reading_list VALUES
('BS-101','Tắt đèn','Ngô Tất Tố','Văn học','Chị Dậu tìm mọi cách cứu chồng trong những ngày làng quê bị thúc sưu.'),
('BS-102','Số đỏ','Vũ Trọng Phụng','Văn học','Những bước tiến thân của Xuân Tóc Đỏ phơi bày các nghịch lý của xã hội thành thị.'),
('BS-103','Những ngày thơ ấu','Nguyên Hồng','Văn học','Hồi ký về tuổi thơ thiếu thốn và tình mẫu tử qua góc nhìn của một đứa trẻ.'),
('BS-104','Gió lạnh đầu mùa','Thạch Lam','Văn học','Tập truyện ngắn khám phá đời sống bình dị qua những khoảnh khắc của lòng trắc ẩn.'),
('BS-105','Đất rừng phương Nam','Đoàn Giỏi','Văn học','Hành trình lưu lạc của cậu bé An dẫn người đọc qua rừng tràm và sông nước Nam Bộ.'),
('BS-106','Tuổi thơ dữ dội','Phùng Quán','Văn học','Những thiếu niên tham gia kháng chiến ở Huế trải qua thử thách của tình bạn và lòng dũng cảm.'),
('BS-107','Mắt biếc','Nguyễn Nhật Ánh','Văn học','Ngạn kể lại tình cảm dành cho Hà Lan từ những ngày thơ ấu ở làng Đo Đo.'),
('BS-108','Hoàng tử bé','Antoine de Saint-Exupéry','Văn học','Cuộc gặp giữa người phi công và cậu bé từ một hành tinh xa gợi suy nghĩ về tình bạn và trách nhiệm.'),
('BS-109','Tiếng gọi nơi hoang dã','Jack London','Văn học','Chú chó Buck học cách sinh tồn giữa vùng đất phương Bắc và dần tìm về bản năng hoang dã.'),
('BS-110','Hai vạn dặm dưới biển','Jules Verne','Văn học','Đoàn thám hiểm khám phá đại dương trên tàu ngầm Nautilus của thuyền trưởng Nemo.'),
('BS-111','Vũ trụ','Carl Sagan','Khoa học','Một hành trình từ các hành tinh đến những thiên hà xa xôi và lịch sử con người tìm hiểu bầu trời.'),
('BS-112','Mùa xuân vắng lặng','Rachel Carson','Khoa học','Tác giả khảo sát tác động của thuốc trừ sâu đối với chim, nguồn nước và các hệ sinh thái.'),
('BS-113','Gen vị kỷ','Richard Dawkins','Khoa học','Giới thiệu góc nhìn tiến hóa từ cấp độ gen để giải thích cạnh tranh, hợp tác và hành vi sinh vật.'),
('BS-114','Lược sử vạn vật','Bill Bryson','Khoa học','Những câu chuyện về các khám phá đã định hình hiểu biết của chúng ta về Trái Đất và sự sống.'),
('BS-115','Việt Nam sử lược','Trần Trọng Kim','Lịch sử','Khái lược các thời kỳ lịch sử Việt Nam qua triều đại, nhân vật và biến cố.'),
('BS-116','Những ngã tư và những cột đèn','Trần Dần','Văn học','Một tiểu thuyết về ký ức, lựa chọn và những góc khuất của đời sống Hà Nội sau chiến tranh.'),
('BS-117','Guns, Germs, and Steel','Jared Diamond','Lịch sử','Khảo sát vai trò của địa lý, cây trồng và vật nuôi trong lịch sử phát triển của các xã hội.'),
('BS-118','The Design of Everyday Things','Don Norman','Công nghệ','Phân tích cách thiết kế đồ vật và giao diện giúp người dùng hiểu hành động nào có thể thực hiện.'),
('BS-119','Grokking Algorithms','Aditya Bhargava','Công nghệ','Dẫn nhập trực quan về tìm kiếm, sắp xếp, đồ thị và cách so sánh chi phí của thuật toán.'),
('BS-120','Designing Data-Intensive Applications','Martin Kleppmann','Công nghệ','Trình bày các đánh đổi khi thiết kế hệ thống lưu trữ, sao chép và xử lý dữ liệu phân tán.'),
('BS-121','Refactoring','Martin Fowler','Công nghệ','Hướng dẫn cải thiện cấu trúc mã nguồn qua từng thay đổi nhỏ trong khi bảo toàn hành vi chương trình.'),
('BS-122','Atomic Habits','James Clear','Kinh tế & Kỹ năng','Giới thiệu cách thiết kế môi trường và xây dựng thói quen bằng những thay đổi nhỏ lặp lại hằng ngày.'),
('BS-123','Deep Work','Cal Newport','Kinh tế & Kỹ năng','Khám phá các cách tổ chức thời gian và giảm xao nhãng khi thực hiện công việc đòi hỏi tập trung.'),
('BS-124','The Psychology of Money','Morgan Housel','Kinh tế & Kỹ năng','Các câu chuyện ngắn phân tích ảnh hưởng của trải nghiệm, tâm lý và thời gian đến quyết định tài chính.');

START TRANSACTION;
INSERT INTO authors(name)
SELECT DISTINCT s.author_name FROM seed_reading_list s
WHERE NOT EXISTS (SELECT 1 FROM authors a WHERE a.name = s.author_name);

INSERT INTO books(title, author_id, category_id, description)
SELECT s.title, a.id, c.id, s.synopsis
FROM seed_reading_list s
JOIN (SELECT name, MIN(id) AS id FROM authors GROUP BY name) a ON a.name = s.author_name
JOIN categories c ON c.name = s.category_name
WHERE NOT EXISTS (SELECT 1 FROM books b WHERE b.title = s.title AND b.author_id = a.id);

INSERT INTO book_copies(book_id, barcode)
SELECT MIN(b.id), CONCAT(s.stock_code, '-', n.copy_no)
FROM seed_reading_list s
JOIN authors a ON a.name = s.author_name
JOIN books b ON b.author_id = a.id AND b.title = s.title
CROSS JOIN (SELECT 1 AS copy_no UNION ALL SELECT 2) n
WHERE NOT EXISTS (SELECT 1 FROM book_copies bc WHERE bc.barcode = CONCAT(s.stock_code, '-', n.copy_no))
GROUP BY s.stock_code, n.copy_no;
COMMIT;
DROP TEMPORARY TABLE seed_reading_list;

-- Bổ sung thông tin ấn bản mẫu cho cả dữ liệu đã nhập trước đây.
UPDATE books b
JOIN authors a ON a.id = b.author_id
JOIN (
    SELECT 'Dế Mèn phiêu lưu ký' AS title, 'Tô Hoài' AS author_name, 'NXB Kim Đồng' AS publisher, 2020 AS publish_year
    UNION ALL SELECT 'Lược sử thời gian', 'Stephen Hawking', 'NXB Trẻ', 2019
    UNION ALL SELECT 'Tắt đèn', 'Ngô Tất Tố', 'NXB Văn Học', 2024
    UNION ALL SELECT 'Số đỏ', 'Vũ Trọng Phụng', 'NXB Văn Học', 2013
    UNION ALL SELECT 'Những ngày thơ ấu', 'Nguyên Hồng', 'NXB Kim Đồng', 2024
    UNION ALL SELECT 'Gió lạnh đầu mùa', 'Thạch Lam', 'NXB Kim Đồng', 2025
    UNION ALL SELECT 'Đất rừng phương Nam', 'Đoàn Giỏi', 'NXB Kim Đồng', 1957
    UNION ALL SELECT 'Tuổi thơ dữ dội', 'Phùng Quán', 'NXB Kim Đồng', 2025
    UNION ALL SELECT 'Mắt biếc', 'Nguyễn Nhật Ánh', 'NXB Trẻ', 2026
    UNION ALL SELECT 'Hoàng tử bé', 'Antoine de Saint-Exupéry', 'NXB Mỹ Thuật', 2017
    UNION ALL SELECT 'Tiếng gọi nơi hoang dã', 'Jack London', 'NXB Văn hóa - Thông tin', 2013
    UNION ALL SELECT 'Hai vạn dặm dưới biển', 'Jules Verne', 'NXB Văn Học', 2023
    UNION ALL SELECT 'Vũ trụ', 'Carl Sagan', 'NXB Thế Giới', 2017
    UNION ALL SELECT 'Mùa xuân vắng lặng', 'Rachel Carson', 'NXB Thế Giới', 2021
    UNION ALL SELECT 'Gen vị kỷ', 'Richard Dawkins', 'NXB Tri Thức', 2019
    UNION ALL SELECT 'Lược sử vạn vật', 'Bill Bryson', 'NXB Khoa học Xã hội', 2022
    UNION ALL SELECT 'Việt Nam sử lược', 'Trần Trọng Kim', 'Tân Việt', 1954
    UNION ALL SELECT 'Những ngã tư và những cột đèn', 'Trần Dần', 'NXB Hội Nhà Văn', 2022
    UNION ALL SELECT 'Guns, Germs, and Steel', 'Jared Diamond', 'W. W. Norton & Company', 1997
    UNION ALL SELECT 'The Design of Everyday Things', 'Don Norman', 'Basic Books', 2013
    UNION ALL SELECT 'Grokking Algorithms', 'Aditya Bhargava', 'Manning Publications', 2016
    UNION ALL SELECT 'Designing Data-Intensive Applications', 'Martin Kleppmann', 'O’Reilly Media', 2017
    UNION ALL SELECT 'Refactoring', 'Martin Fowler', 'Addison-Wesley Professional', 2018
    UNION ALL SELECT 'Atomic Habits', 'James Clear', 'Avery', 2018
    UNION ALL SELECT 'Deep Work', 'Cal Newport', 'Grand Central Publishing', 2016
    UNION ALL SELECT 'The Psychology of Money', 'Morgan Housel', 'Harriman House', 2020
) editions ON editions.title = b.title AND editions.author_name = a.name
SET b.publisher = IF(COALESCE(TRIM(b.publisher), '') = '', editions.publisher, b.publisher),
    b.publish_year = COALESCE(b.publish_year, editions.publish_year)
WHERE COALESCE(TRIM(b.publisher), '') = '' OR b.publish_year IS NULL;

-- Bìa lưu trong client/public/covers. Giữ ảnh do thủ thư đã chọn.
UPDATE books b
JOIN authors a ON a.id = b.author_id
JOIN (
    SELECT 'Dế Mèn phiêu lưu ký' AS title, 'Tô Hoài' AS author_name, '/covers/de-men-phieu-luu-ky.jpg' AS cover_url
    UNION ALL SELECT 'Lược sử thời gian' AS title, 'Stephen Hawking' AS author_name, '/covers/luoc-su-thoi-gian.jpg' AS cover_url
    UNION ALL SELECT 'Cho tôi xin một vé đi tuổi thơ' AS title, 'Nguyễn Nhật Ánh' AS author_name, '/covers/cho-toi-xin-mot-ve-di-tuoi-tho.jpg' AS cover_url
    UNION ALL SELECT 'Clean Code — Mã sạch và con đường trở thành lập trình viên giỏi' AS title, 'Robert C. Martin' AS author_name, '/covers/clean-code.jpg' AS cover_url
    UNION ALL SELECT 'Sapiens: Lược sử loài người' AS title, 'Yuval Noah Harari' AS author_name, '/covers/sapiens-luoc-su-loai-nguoi.jpg' AS cover_url
    UNION ALL SELECT 'Tư duy nhanh và chậm' AS title, 'Daniel Kahneman' AS author_name, '/covers/tu-duy-nhanh-va-cham.jpg' AS cover_url
    UNION ALL SELECT 'Chí Phèo và tuyển tập truyện ngắn' AS title, 'Nam Cao' AS author_name, '/covers/chi-pheo-va-tuyen-tap-truyen-ngan.jpg' AS cover_url
    UNION ALL SELECT 'Clean Architecture — Kiến trúc phần mềm sạch' AS title, 'Robert C. Martin' AS author_name, '/covers/clean-architecture.jpg' AS cover_url
    UNION ALL SELECT 'Tắt đèn' AS title, 'Ngô Tất Tố' AS author_name, '/covers/tat-den.jpg' AS cover_url
    UNION ALL SELECT 'Số đỏ' AS title, 'Vũ Trọng Phụng' AS author_name, '/covers/so-do.png' AS cover_url
    UNION ALL SELECT 'Những ngày thơ ấu' AS title, 'Nguyên Hồng' AS author_name, '/covers/nhung-ngay-tho-au.jpg' AS cover_url
    UNION ALL SELECT 'Gió lạnh đầu mùa' AS title, 'Thạch Lam' AS author_name, '/covers/gio-lanh-dau-mua.jpg' AS cover_url
    UNION ALL SELECT 'Đất rừng phương Nam' AS title, 'Đoàn Giỏi' AS author_name, '/covers/dat-rung-phuong-nam.jpg' AS cover_url
    UNION ALL SELECT 'Tuổi thơ dữ dội' AS title, 'Phùng Quán' AS author_name, '/covers/tuoi-tho-du-doi.jpg' AS cover_url
    UNION ALL SELECT 'Mắt biếc' AS title, 'Nguyễn Nhật Ánh' AS author_name, '/covers/mat-biec.jpg' AS cover_url
    UNION ALL SELECT 'Hoàng tử bé' AS title, 'Antoine de Saint-Exupéry' AS author_name, '/covers/hoang-tu-be.png' AS cover_url
    UNION ALL SELECT 'Tiếng gọi nơi hoang dã' AS title, 'Jack London' AS author_name, '/covers/tieng-goi-noi-hoang-da.jpg' AS cover_url
    UNION ALL SELECT 'Hai vạn dặm dưới biển' AS title, 'Jules Verne' AS author_name, '/covers/hai-van-dam-duoi-bien.jpg' AS cover_url
    UNION ALL SELECT 'Vũ trụ' AS title, 'Carl Sagan' AS author_name, '/covers/vu-tru.jpg' AS cover_url
    UNION ALL SELECT 'Mùa xuân vắng lặng' AS title, 'Rachel Carson' AS author_name, '/covers/mua-xuan-vang-lang.webp' AS cover_url
    UNION ALL SELECT 'Gen vị kỷ' AS title, 'Richard Dawkins' AS author_name, '/covers/gen-vi-ky.jpg' AS cover_url
    UNION ALL SELECT 'Lược sử vạn vật' AS title, 'Bill Bryson' AS author_name, '/covers/luoc-su-van-vat.jpg' AS cover_url
    UNION ALL SELECT 'Việt Nam sử lược' AS title, 'Trần Trọng Kim' AS author_name, '/covers/viet-nam-su-luoc.jpg' AS cover_url
    UNION ALL SELECT 'Những ngã tư và những cột đèn' AS title, 'Trần Dần' AS author_name, '/covers/nhung-nga-tu-va-nhung-cot-den.jpg' AS cover_url
    UNION ALL SELECT 'Guns, Germs, and Steel' AS title, 'Jared Diamond' AS author_name, '/covers/guns-germs-and-steel.jpg' AS cover_url
    UNION ALL SELECT 'The Design of Everyday Things' AS title, 'Don Norman' AS author_name, '/covers/the-design-of-everyday-things.jpg' AS cover_url
    UNION ALL SELECT 'Grokking Algorithms' AS title, 'Aditya Bhargava' AS author_name, '/covers/grokking-algorithms.jpg' AS cover_url
    UNION ALL SELECT 'Designing Data-Intensive Applications' AS title, 'Martin Kleppmann' AS author_name, '/covers/designing-data-intensive-applications.jpg' AS cover_url
    UNION ALL SELECT 'Refactoring' AS title, 'Martin Fowler' AS author_name, '/covers/refactoring.jpg' AS cover_url
    UNION ALL SELECT 'Atomic Habits' AS title, 'James Clear' AS author_name, '/covers/atomic-habits.jpg' AS cover_url
    UNION ALL SELECT 'Deep Work' AS title, 'Cal Newport' AS author_name, '/covers/deep-work.jpg' AS cover_url
    UNION ALL SELECT 'The Psychology of Money' AS title, 'Morgan Housel' AS author_name, '/covers/the-psychology-of-money.jpg' AS cover_url
) covers ON covers.title = b.title AND covers.author_name = a.name
SET b.cover_url = covers.cover_url
WHERE b.cover_url IS NULL OR TRIM(b.cover_url) = '';
