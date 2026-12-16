import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import defaultUserModel, { toPublicUser } from '../models/userModel.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { signAccessToken } from '../utils/jwt.js'
import { createGoogleTokenVerifier } from '../utils/googleAuth.js'
import { validateLoginInput, validateRegisterInput, validateProfileInput } from '../utils/validators.js'

import { createRegistrationOtp, sendRegistrationEmail } from './registrationOtp.js'

const BCRYPT_SALT_ROUNDS = 10
// Only an explicit non-bcrypt marker permits first-time setup. Legacy hashes stay protected.
const GOOGLE_ONLY_PREFIX = '!google-only:'
const isGoogleOnly = user => user?.password_hash?.startsWith(GOOGLE_ONLY_PREFIX) === true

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
  const resetOtp = createRegistrationOtp((email, code) => sendEmail(email, code, 'Mã đặt lại mật khẩu thư viện'), now)
  const tickets = new Map()
  const clock = now || Date.now
  // Bind a recent Google sign-in to the current password, including legacy random hashes.
  const passwordTag = user => crypto.createHmac('sha256', jwtSecret)
    .update(JSON.stringify(['google-password', user.id, user.email, user.password_hash])).digest('hex')
  function canSetPassword(user, proof) {
    return isGoogleOnly(user) && proof?.until > clock() && proof.tag === passwordTag(user)
  }
  function sessionUser(user, proof) {
    return { ...toPublicUser(user), googlePasswordUntil: canSetPassword(user, proof) ? proof.until : null }
  }
  return {
    async requestReset(payload) {
      const email = typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : ''
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('Vui lòng nhập email hợp lệ.', 400)
      const user = await userModel.findByEmail(email)
      if (!user) throw new AppError('Email này chưa có tài khoản thư viện.', 404)
      return resetOtp.issue({ email: user.email, id: user.id, previousHash: user.password_hash })
    },

    verifyReset(payload) {
      const member = resetOtp.consume(payload || {})
      const token = crypto.randomUUID()
      const lifetime = 5 * 60_000
      tickets.set(token, { member, expires: (now || Date.now)() + lifetime })
      setTimeout(() => tickets.delete(token), lifetime).unref()
      return { token }
    },

    async completeReset(payload) {
      const { token, password } = payload || {}
      const ticket = tickets.get(token)
      if (!ticket || ticket.expires <= (now || Date.now)()) throw new AppError('Phiên đặt lại đã hết hạn. Hãy yêu cầu mã mới.', 410)
      if (typeof password !== 'string' || password.length < 6 || Buffer.byteLength(password) > 72)
        throw new AppError('Mật khẩu cần ít nhất 6 ký tự và tối đa 72 byte.', 400)
      const hash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
      if (!await userModel.changePassword(ticket.member.id, ticket.member.previousHash, hash))
        throw new AppError('Mật khẩu đã thay đổi. Hãy yêu cầu mã mới.', 409)
      tickets.delete(token)
      return { ok: true }
    },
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

    async updateProfile(id, payload, proof) {
      const { value, errors } = validateProfileInput(payload)
      if (errors) throw new AppError(Object.values(errors)[0], 400, errors)
      return { user: sessionUser(await userModel.updateProfile(id, value), proof) }
    },

    async changePassword(id, payload, proof) {
      const { current_password, new_password } = payload || {}
      if (typeof new_password !== 'string' || new_password.length < 6 || Buffer.byteLength(new_password) > 72) {
        throw new AppError('Mật khẩu mới cần ít nhất 6 ký tự và tối đa 72 byte.', 400)
      }
      const user = await userModel.findById(id)
      if (!user || user.status !== 'active') throw new AppError('Phiên đăng nhập không hợp lệ.', 401)
      if (isGoogleOnly(user)) {
        if (!canSetPassword(user, proof)) {
          throw new AppError('Vui lòng đăng nhập lại bằng Google để đặt mật khẩu lần đầu.', 409)
        }
      } else if (!current_password || typeof current_password !== 'string') {
        throw new AppError('Vui lòng nhập mật khẩu hiện tại.', proof ? 409 : 400)
      } else if (!await bcrypt.compare(current_password, user.password_hash)) {
        throw new AppError('Mật khẩu hiện tại không chính xác.', 400)
      }
      const hash = await bcrypt.hash(new_password, BCRYPT_SALT_ROUNDS)
      if (!await userModel.changePassword(id, user.password_hash, hash)) {
        throw new AppError('Mật khẩu đã thay đổi. Vui lòng thử lại.', 409)
      }
      return { ok: true }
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
        const password_hash = GOOGLE_ONLY_PREFIX + crypto.randomUUID()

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

      const proof = isGoogleOnly(user) ? {
        until: Math.min(googleProfile.issuedAt, clock()) + 10 * 60_000,
        tag: passwordTag(user),
      } : undefined
      const token = signAccessToken(user, jwtSecret, jwtExpiresIn, proof)
      return { token, user: sessionUser(user, proof) }
    },

    async getCurrentUser(userId, proof) {
      const user = await userModel.findById(userId)
      if (!user) {
        throw new AppError('Phiên đăng nhập không hợp lệ.', 401)
      }
      if (user.status !== 'active') {
        throw new AppError('Tài khoản của bạn đã bị khóa.', 403)
      }
      return {
        user: sessionUser(user, proof),
      }
    },
  }
}
