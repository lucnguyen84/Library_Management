import 'dotenv/config'

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: Number(process.env.DB_PORT) || 3306,
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME || 'library_db',
  DB_SSL: process.env.DB_SSL === 'true',
  DB_SSL_CA: process.env.DB_SSL_CA?.replace(/\\n/g, '\n'),
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
}

/**
 * Ensures critical environment secrets are configured before starting the HTTP server.
 */
export function assertRequiredEnv(config = process.env) {
  if (!config.JWT_SECRET?.trim()) {
    throw new Error(
      'Thiếu biến môi trường JWT_SECRET. Hãy sao chép server/.env.example thành server/.env và cấu hình JWT_SECRET.'
    )
  }
  if (config.NODE_ENV !== 'production') return
  const required = ['CORS_ORIGIN', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
    'GOOGLE_CLIENT_ID', 'GEMINI_API_KEY', 'GEMINI_MODEL']
  if (config.RENDER || config.BREVO_API_KEY) required.push('BREVO_API_KEY', 'MAIL_FROM')
  else required.push('GMAIL_USER', 'GMAIL_APP_PASSWORD')
  const missing = required.filter(key => !config[key]?.trim())
  if (missing.length) throw new Error('Thiếu cấu hình production: ' + missing.join(', '))
  if (config.JWT_SECRET.trim().length < 32) throw new Error('JWT_SECRET cần ít nhất 32 ký tự.')
  const port = Number(config.DB_PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('DB_PORT không hợp lệ.')
  if (config.RENDER && config.DB_SSL !== 'true') throw new Error('Render yêu cầu DB_SSL=true.')
  for (const value of config.CORS_ORIGIN.split(',')) {
    const origin = value.trim()
    if (!URL.canParse(origin) || !origin.startsWith('https://') || origin.includes('*') ||
        new URL(origin).origin !== origin) {
      throw new Error('CORS_ORIGIN cần URL HTTPS chính xác, không có đường dẫn hoặc dấu / cuối.')
    }
  }
}
