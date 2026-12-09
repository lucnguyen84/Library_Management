-- Run once on an existing library_db before starting the updated backend.
USE library_db;
ALTER TABLE borrow_records
    ADD COLUMN pickup_date DATE,
    ADD COLUMN reader_note VARCHAR(500);
