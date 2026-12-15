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
// Shared MySQL accounts may not have CREATE TEMPORARY TABLES.
const tuples = extended.match(/INSERT INTO seed_reading_list VALUES\s*([\s\S]*?);\s*START TRANSACTION;/)?.[1]
if (!tuples) throw new Error('Không tìm thấy danh mục mở rộng.')
const columns = ['stock_code', 'title', 'author_name', 'category_name', 'synopsis']
const rows = tuples.trim().split(/,\s*\r?\n/).map(row => {
  const fields = row.match(/'(?:''|[^'])*'/g)
  if (fields?.length !== columns.length) throw new Error('Dòng sách không hợp lệ: ' + row)
  return 'SELECT ' + fields.map((field, i) => field + ' AS ' + columns[i]).join(', ')
})
const repair = ('SET NAMES utf8mb4;\n' + extended.slice(extended.indexOf('START TRANSACTION;')))
  .replaceAll('FROM seed_reading_list s', 'FROM (\n' + rows.join('\nUNION ALL ') + '\n) s')
  .replace('DROP TEMPORARY TABLE seed_reading_list;', '')
  .replace(/= (s\.(?:author_name|category_name|title))\b/g, '= CAST($1 AS BINARY)')
  .replace(/((?:covers|editions)\.(?:title|author_name)) = /g, 'CAST($1 AS BINARY) = ')
  .replace('barcode = CONCAT(s.stock_code', 'barcode = BINARY CONCAT(s.stock_code')
if (repair.includes('seed_reading_list')) throw new Error('Còn tham chiếu tới bảng tạm.')
writeFileSync(new URL('repair-catalog.sql', import.meta.url), repair, 'utf8')
const sql = [
  '-- MySQL 8.4. Select an empty database before importing.',
  "SET NAMES utf8mb4;",
  "SET time_zone = '+07:00';",
  schema, 'START TRANSACTION;', catalog, 'COMMIT;', repair,
].join('\n')
writeFileSync(new URL('production.sql', import.meta.url), sql, 'utf8')
console.log('Đã tạo database/production.sql. Chưa kết nối hoặc ghi dữ liệu vào MySQL.')
