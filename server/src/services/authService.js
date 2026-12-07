import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import defaultUserModel, { toPublicUser } from '../models/userModel.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { signAccessToken } from '../utils/jwt.js'
import { createGoogleTokenVerifier } from '../utils/googleAuth.js'
import { validateLoginInput, validateRegisterInput } from '../utils/validators.js'

import { createRegistrationOtp, sendRegistrationEmail } from './registrationOtp.js'

const BCRYPT_SALT_ROUNDS = 10

/**
 * Creates the authentication service handling registration, login, and session lookup.
 */
export function createAuthService({
  sendEmail = sendRegistrationEmail,
  now,
  userModel = defaultUserModel,
  jwtSecret = env.JWT_SECRET,
  jwtExpiresIn = env.JWT_EXPIRES_IN,
  googleClientId = env.GOOGLE_CLIENT_ID,
  verifyGoogleToken = createGoogleTokenVerifier(googleClientId),
} = {}) {
  const otp = createRegistrationOtp(sendEmail, now)
  return {
    async register(payload) {
      const { value, errors } = validateRegisterInput(payload)
      if (errors) {
        throw new AppError('Dữ liệu đăng ký không hợp lệ.', 400, errors)
      }

      const existing = await userModel.findByEmail(value.email)
      if (existing) {
        throw new AppError('Email này đã được đăng ký trong hệ thống.', 409)
      }

      const password_hash = await bcrypt.hash(value.password, BCRYPT_SALT_ROUNDS)

      return otp.issue({ full_name: value.full_name, email: value.email, phone: value.phone, password_hash })
    },

    cancelRegistration(payload) {
      otp.cancel(payload?.challengeId)
    },

    async verifyRegistration(payload) {
      const member = otp.consume(payload || {})
      let created
      try {
        created = await userModel.createMember(member)
      } catch (err) {
        if (err?.code === 'ER_DUP_ENTRY') {
          throw new AppError('Email này đã được đăng ký trong hệ thống.', 409)
        }
        throw err
      }

      const token = signAccessToken(created, jwtSecret, jwtExpiresIn)
      return {
        token,
        user: toPublicUser(created),
      }
    },

    async login(payload) {
      const { value, errors } = validateLoginInput(payload)
      if (errors) {
        throw new AppError('Dữ liệu đăng nhập không hợp lệ.', 400, errors)
      }

      const user = await userModel.findByEmail(value.email)
      // Guard against non-bcrypt placeholder hashes (e.g. '!' in locked demo seed rows).
      const hasBcryptHash =
        Boolean(user) &&
        typeof user.password_hash === 'string' &&
        user.password_hash.startsWith('$2')

      const isMatch = hasBcryptHash
        ? await bcrypt.compare(value.password, user.password_hash)
        : false

      if (!isMatch) {
        throw new AppError('Email hoặc mật khẩu không chính xác.', 401)
      }

      if (user.status !== 'active') {
        throw new AppError(
          'Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.',
          403
        )
      }

      const token = signAccessToken(user, jwtSecret, jwtExpiresIn)
      return {
        token,
        user: toPublicUser(user),
      }
    },

    async loginWithGoogle(payload) {
      const credential = typeof payload?.credential === 'string' ? payload.credential.trim() : ''
      if (!credential) {
        throw new AppError('Thiếu mã xác thực từ Google.', 400)
      }

      const googleProfile = await verifyGoogleToken(credential)

      let user = await userModel.findByEmail(googleProfile.email)
      if (!user) {
        // Satisfy NOT NULL password_hash without storing a guessable password or modifying DB schema.
        const randomPassword = crypto.randomBytes(32).toString('hex')
        const password_hash = await bcrypt.hash(randomPassword, BCRYPT_SALT_ROUNDS)

        try {
          user = await userModel.createMember({
            full_name: googleProfile.full_name,
            email: googleProfile.email,
            password_hash,
            phone: null,
          })
        } catch (err) {
          if (err?.code === 'ER_DUP_ENTRY') {
            user = await userModel.findByEmail(googleProfile.email)
          } else {
            throw err
          }
        }
      }

      if (!user) {
        throw new AppError('Không thể tạo tài khoản từ Google.', 500)
      }

      if (user.status !== 'active') {
        throw new AppError(
          'Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.',
          403
        )
      }

      const token = signAccessToken(user, jwtSecret, jwtExpiresIn)
      return {
        token,
        user: toPublicUser(user),
      }
    },

    async getCurrentUser(userId) {
      const user = await userModel.findById(userId)
      if (!user) {
        throw new AppError('Phiên đăng nhập không hợp lệ.', 401)
      }
      if (user.status !== 'active') {
        throw new AppError('Tài khoản của bạn đã bị khóa.', 403)
      }
      return {
        user: toPublicUser(user),
      }
    },
  }
}
