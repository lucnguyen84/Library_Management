import { readFileSync, writeFileSync } from 'node:fs'

// Generate an import for a fresh, already selected database on a managed MySQL host.
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
function section(source, name) {
  const start = '-- BEGIN ' + name
  const end = '-- END ' + name
  if (!source.includes(start) || !source.includes(end)) throw new Error('Thiếu phần SQL ' + name)
  return source.split(start)[1].split(end)[0].trim()
}
const schema = section(read('schema.sql'), 'FRESH SCHEMA')
const seed = read('seed.sql')
const catalog = section(seed, 'PRODUCTION CATALOG')
const extended = seed.split('-- BEGIN EXTENDED CATALOG')[1]
if (!extended || /@demo_|@demo\.invalid|\b(users|borrow_records|reviews)\b/i.test(catalog + extended)) {
  throw new Error('Kiểm tra lại danh mục trước khi xuất SQL.')
}
const sql = [
  '-- MySQL 8.4. Select an empty database before importing.',
  "SET NAMES utf8mb4;",
  "SET time_zone = '+07:00';",
  schema, 'START TRANSACTION;', catalog, 'COMMIT;', extended,
].join('\n')
writeFileSync(new URL('production.sql', import.meta.url), sql, 'utf8')
console.log('Đã tạo database/production.sql. Chưa kết nối hoặc ghi dữ liệu vào MySQL.')
