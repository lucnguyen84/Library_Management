import mysql from 'mysql2/promise'
import { setTimeout as delay } from 'node:timers/promises'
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
  connectTimeout: env.NODE_ENV === 'production' ? 20000 : 10000,
  // Leave room for a second process during rolling deploys on Filess (5 connections).
  ...(env.NODE_ENV === 'production'
    ? { connectionLimit: 2, maxIdle: 1, idleTimeout: 60000 }
    : { connectionLimit: 10 }),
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

const transientErrors = new Set(['ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EAI_AGAIN', 'PROTOCOL_CONNECTION_LOST'])

export function mysqlLimit(error) {
  if (error.code === 'ER_TOO_MANY_USER_CONNECTIONS') return 'max_user_connections'
  if (error.code !== 'ER_USER_LIMIT_REACHED') return ''
  // Log only the resource name, never the database username or full server message.
  return /\b(max_user_connections|max_connections_per_hour|max_questions|max_updates|max_queries_per_hour|max_updates_per_hour)\b/i
    .exec(error.sqlMessage || error.message)?.[1].toLowerCase() || 'unknown'
}

export async function connectOnStartup(check = testConnection, wait = delay) {
  for (let attempt = 1; ; attempt++) {
    try {
      await check()
      return
    } catch (error) {
      const busy = mysqlLimit(error) === 'max_user_connections'
      if (attempt >= 5 || (!busy && !transientErrors.has(error.code))) throw error
      const seconds = (busy ? 5 : 1) * 2 ** (attempt - 1)
      console.warn(`MySQL ${error.code} (lần ${attempt}/5), thử lại sau ${seconds} giây.`)
      await wait(seconds * 1000)
    }
  }
}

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
