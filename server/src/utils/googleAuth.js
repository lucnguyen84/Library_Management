import { OAuth2Client } from 'google-auth-library'
import { env } from '../config/env.js'
import { AppError } from './appError.js'

/**
 * Creates a Google ID token verifier bound to the configured OAuth Web Client ID.
 */
export function createGoogleTokenVerifier(googleClientId = env.GOOGLE_CLIENT_ID) {
  const clientId = typeof googleClientId === 'string' ? googleClientId.trim() : ''
  const client = clientId ? new OAuth2Client(clientId) : null

  return async function verifyGoogleIdToken(credential) {
    if (!client) {
      throw new AppError(
        'Đăng nhập bằng Google chưa được cấu hình trên máy chủ (thiếu GOOGLE_CLIENT_ID).',
        503
      )
    }

    let ticket
    try {
      ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId,
      })
    } catch {
      throw new AppError('Xác thực Google không hợp lệ hoặc đã hết hạn.', 401)
    }

    const payload = ticket.getPayload()
    if (!payload || !payload.email) {
      throw new AppError('Không lấy được email từ tài khoản Google.', 401)
    }

    if (payload.email_verified !== true) {
      throw new AppError('Email Google của bạn chưa được xác minh.', 403)
    }

    const email = payload.email.trim().toLowerCase()
    if (email.length > 100) {
      throw new AppError('Email vượt quá độ dài cho phép (100 ký tự).', 400)
    }

    const full_name =
      (typeof payload.name === 'string' ? payload.name.trim() : '').slice(0, 100) ||
      email.split('@')[0].slice(0, 100) ||
      'Bạn đọc Google'

    return { email, full_name, issuedAt: payload.iat * 1000 }
  }
}
