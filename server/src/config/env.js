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
  JWT_SECRET: process.env.JWT_SECRET || '',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
}

/**
 * Ensures critical environment secrets are configured before starting the HTTP server.
 */
export function assertRequiredEnv() {
  if (!env.JWT_SECRET || !env.JWT_SECRET.trim()) {
    throw new Error(
      'Thiếu biến môi trường JWT_SECRET. Hãy sao chép server/.env.example thành server/.env và cấu hình JWT_SECRET.'
    )
  }
}
