import mysql from 'mysql2/promise'
import { env } from './env.js'

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  ssl: env.DB_SSL ? { rejectUnauthorized: true, verifyIdentity: true, ca: env.DB_SSL_CA || undefined } : undefined,
  timezone: env.NODE_ENV === 'production' ? '+07:00' : 'local',
  waitForConnections: true,
  connectionLimit: env.NODE_ENV === 'production' ? 5 : 10,
  queueLimit: 100,
  charset: 'utf8mb4',
})

if (env.NODE_ENV === 'production') {
  // Queue this before the first query so NOW() and CURRENT_DATE follow Vietnam time.
  pool.on('connection', connection => {
    connection.query("SET time_zone = '+07:00'", error => {
      if (error) connection.destroy()
    })
  })
}

/**
 * Verifies MySQL connectivity on server startup.
 */
export async function testConnection() {
  const connection = await pool.getConnection()
  try {
    await connection.query(env.NODE_ENV === 'production'
      ? 'SELECT pickup_date, hold_until, received_at FROM borrow_records LIMIT 0'
      : 'SELECT 1')
  } finally {
    connection.release()
  }
}
