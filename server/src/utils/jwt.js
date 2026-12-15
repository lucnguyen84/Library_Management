import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { AppError } from './appError.js'

/**
 * Signs a JWT access token containing user ID (sub) and role.
 */
export function signAccessToken(user, secret = env.JWT_SECRET, expiresIn = env.JWT_EXPIRES_IN, googleProof) {
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET chưa được cấu hình.')
  }
  return jwt.sign({ sub: user.id, role: user.role, googleProof }, secret, { expiresIn })
}

/**
 * Verifies a JWT access token and converts invalid/expired errors into 401 AppError.
 */
export function verifyAccessToken(token, secret = env.JWT_SECRET) {
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET chưa được cấu hình.')
  }
  try {
    return jwt.verify(token, secret)
  } catch {
    throw new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401)
  }
}
