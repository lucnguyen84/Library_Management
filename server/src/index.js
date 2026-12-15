import { assertRequiredEnv, env } from './config/env.js'
import { expireReservations } from './services/librarianLoans.js'
import { pool, connectOnStartup, mysqlLimit } from './config/db.js'
import { createApp } from './app.js'

async function startServer() {
  assertRequiredEnv()

  try {
    await connectOnStartup()
    console.log('Kết nối MySQL thành công.')
  } catch (err) {
    const limit = mysqlLimit(err)
    if (limit) console.error('Đã chạm hạn mức MySQL:', err.code, limit)
    else console.error('Không thể kết nối MySQL. Kiểm tra cấu hình DB và TLS.', err.code)
    process.exit(1)
  }

  async function sweep() {
    try {
      await expireReservations(pool)
    } catch (error) {
      console.error('Không thể cập nhật phiếu hết hạn:', error.code)
    } finally {
      setTimeout(sweep, 15000).unref()
    }
  }
  await sweep()
  const app = createApp()
  const host = env.NODE_ENV === 'production' ? '0.0.0.0' : undefined
  const server = app.listen(env.PORT, host, () => {
    console.log(`Library Management API đang chạy tại cổng ${env.PORT}`)
  })
  process.once('SIGTERM', () => {
    server.close(async () => {
      await pool.end()
      process.exit(0)
    })
  })
}

startServer()
