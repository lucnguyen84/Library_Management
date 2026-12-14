import { assertRequiredEnv, env } from './config/env.js'
import { expireReservations } from './services/librarianLoans.js'
import { pool, testConnection } from './config/db.js'
import { createApp } from './app.js'

async function startServer() {
  assertRequiredEnv()

  try {
    await testConnection()
    console.log(`Kết nối MySQL (${env.DB_NAME}@${env.DB_HOST}:${env.DB_PORT}) thành công.`)
  } catch (err) {
    console.error(
      `Không thể kết nối MySQL (${env.DB_NAME}@${env.DB_HOST}:${env.DB_PORT}). Hãy kiểm tra dịch vụ MySQL và file server/.env.`,
      err.message
    )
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
  void sweep()
  const app = createApp()
  app.listen(env.PORT, () => {
    console.log(`Library Management API đang chạy tại http://localhost:${env.PORT}`)
  })
}

startServer()
