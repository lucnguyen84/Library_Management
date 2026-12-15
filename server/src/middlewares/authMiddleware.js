import defaultUserModel, { toPublicUser } from '../models/userModel.js'
import { env } from '../config/env.js'
import { AppError } from '../utils/appError.js'
import { verifyAccessToken } from '../utils/jwt.js'

/**
 * Authenticates incoming Bearer JWT requests and loads the current active user.
 */
export function createAuthenticate({
  userModel = defaultUserModel,
  jwtSecret = env.JWT_SECRET,
} = {}) {
  return async function authenticate(req, _res, next) {
    try {
      const authHeader = req.headers.authorization || ''
      const [scheme, token] = authHeader.split(' ')

      if (scheme !== 'Bearer' || !token) {
        throw new AppError('Vui lòng đăng nhập để tiếp tục.', 401)
      }

      const decoded = verifyAccessToken(token, jwtSecret)
      const user = await userModel.findById(decoded.sub)

      if (!user) {
        throw new AppError('Phiên đăng nhập không hợp lệ.', 401)
      }

      if (user.status !== 'active') {
        throw new AppError('Tài khoản của bạn đã bị khóa.', 403)
      }

      req.auth = { userId: user.id, role: user.role, googleProof: decoded.googleProof }
      req.user = toPublicUser(user)
      next()
    } catch (err) {
      next(err)
    }
  }
}

/**
 * Optionally authenticates Bearer JWT requests; falls back to guest when missing or invalid.
 */
export function createOptionalAuthenticate({
  userModel = defaultUserModel,
  jwtSecret = env.JWT_SECRET,
} = {}) {
  return async function optionalAuthenticate(req, _res, next) {
    try {
      const authHeader = req.headers.authorization || ''
      const [scheme, token] = authHeader.split(' ')

      if (scheme !== 'Bearer' || !token) {
        req.auth = null
        req.user = null
        return next()
      }

      const decoded = verifyAccessToken(token, jwtSecret)
      const user = await userModel.findById(decoded.sub)

      if (!user || user.status !== 'active') {
        req.auth = null
        req.user = null
        return next()
      }

      req.auth = { userId: user.id, role: user.role }
      req.user = toPublicUser(user)
      return next()
    } catch {
      req.auth = null
      req.user = null
      return next()
    }
  }
}

/**
 * Restricts route access to users holding one of the specified roles.
 */
export function authorize(...allowedRoles) {
  return function checkRole(req, _res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new AppError('Bạn không có quyền thực hiện thao tác này.', 403))
    }
    return next()
  }
}
