import bcrypt from 'bcryptjs'
import defaultUserModel, { toPublicUser } from '../models/userModel.js'
import { AppError } from '../utils/appError.js'
import { validateRegisterInput } from '../utils/validators.js'

const VALID_ROLES = new Set(['member', 'librarian', 'admin'])
const VALID_STATUSES = new Set(['active', 'locked'])
const BCRYPT_SALT_ROUNDS = 10

function parseUserId(rawId) {
  const str = String(rawId ?? '').trim()
  if (!/^\d+$/.test(str)) {
    throw new AppError('Mã tài khoản không hợp lệ.', 400)
  }
  const id = Number(str)
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError('Mã tài khoản không hợp lệ.', 400)
  }
  return id
}

/**
 * Creates the admin user management service (create user, change role, lock/unlock).
 */
export function createAdminUserService({ userModel = defaultUserModel } = {}) {
  return {
    async createUser(payload) {
      const data = payload && typeof payload === 'object' ? payload : {}
      const { value, errors: regErrors } = validateRegisterInput(data)
      const errors = regErrors ? { ...regErrors } : {}

      const rawRole = data.role
      const role = rawRole === undefined || rawRole === null || rawRole === '' ? 'librarian' : rawRole
      if (typeof role !== 'string' || !VALID_ROLES.has(role)) {
        errors.role = 'Vai trò không hợp lệ.'
      }

      if (Object.keys(errors).length > 0) {
        throw new AppError('Dữ liệu tài khoản không hợp lệ.', 400, errors)
      }

      const existing = await userModel.findByEmail(value.email)
      if (existing) {
        throw new AppError('Email này đã tồn tại trong hệ thống.', 409)
      }

      const password_hash = await bcrypt.hash(value.password, BCRYPT_SALT_ROUNDS)

      let created
      try {
        created = await userModel.createUser({
          full_name: value.full_name,
          email: value.email,
          password_hash,
          phone: value.phone,
          role,
          status: 'active',
        })
      } catch (err) {
        if (err?.code === 'ER_DUP_ENTRY') {
          throw new AppError('Email này đã tồn tại trong hệ thống.', 409)
        }
        throw err
      }

      return { item: toPublicUser(created) }
    },

    async updateUserRole(rawTargetId, rawRole, currentAdminId) {
      const targetId = parseUserId(rawTargetId)

      if (typeof rawRole !== 'string' || !VALID_ROLES.has(rawRole)) {
        throw new AppError('Vai trò không hợp lệ.', 400)
      }

      if (targetId === currentAdminId && rawRole !== 'admin') {
        throw new AppError('Quản trị viên không thể tự hạ quyền của chính mình.', 403)
      }

      const existing = await userModel.findById(targetId)
      if (!existing) {
        throw new AppError('Không tìm thấy tài khoản.', 404)
      }

      const updated = await userModel.updateRole(targetId, rawRole)
      return { item: toPublicUser(updated) }
    },

    async updateUserStatus(rawTargetId, rawStatus, currentAdminId) {
      const targetId = parseUserId(rawTargetId)

      if (typeof rawStatus !== 'string' || !VALID_STATUSES.has(rawStatus)) {
        throw new AppError('Trạng thái tài khoản không hợp lệ.', 400)
      }

      if (targetId === currentAdminId && rawStatus === 'locked') {
        throw new AppError('Quản trị viên không thể tự khóa tài khoản của chính mình.', 403)
      }

      const existing = await userModel.findById(targetId)
      if (!existing) {
        throw new AppError('Không tìm thấy tài khoản.', 404)
      }

      const updated = await userModel.updateStatus(targetId, rawStatus)
      return { item: toPublicUser(updated) }
    },
  }
}
