import { pool } from '../config/db.js'

const USER_COLUMNS =
  'id, full_name, email, password_hash, phone, role, status, created_at, updated_at'

/**
 * Strips sensitive fields such as password_hash before returning a user object to callers.
 */
export function toPublicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Creates a user repository bound to a MySQL connection pool.
 */
export function createUserModel(dbPool = pool) {
  return {
    async findByEmail(email) {
      const [rows] = await dbPool.execute(
        `SELECT ${USER_COLUMNS} FROM users WHERE email = ? LIMIT 1`,
        [email]
      )
      return rows[0] || null
    },

    async findById(id) {
      const [rows] = await dbPool.execute(
        `SELECT ${USER_COLUMNS} FROM users WHERE id = ? LIMIT 1`,
        [id]
      )
      return rows[0] || null
    },

    async updateProfile(id, { full_name, phone }) {
      await dbPool.execute('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [full_name, phone, id])
      return this.findById(id)
    },

    async changePassword(id, previousHash, newHash) {
      const [result] = await dbPool.execute(
        'UPDATE users SET password_hash = ? WHERE id = ? AND BINARY password_hash = ?',
        [newHash, id, previousHash]
      )
      return result.affectedRows === 1
    },

    async createMember({ full_name, email, password_hash, phone }) {
      return this.createUser({
        full_name,
        email,
        password_hash,
        phone,
        role: 'member',
        status: 'active',
      })
    },

    async createUser({ full_name, email, password_hash, phone, role = 'librarian', status = 'active' }) {
      const [result] = await dbPool.execute(
        `INSERT INTO users (full_name, email, password_hash, phone, role, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [full_name, email, password_hash, phone, role, status]
      )
      return this.findById(result.insertId)
    },

    async updateRole(id, role) {
      const [result] = await dbPool.execute('UPDATE users SET role = ? WHERE id = ?', [role, id])
      if (!result.affectedRows) return null
      return this.findById(id)
    },

    async updateStatus(id, status) {
      const [result] = await dbPool.execute('UPDATE users SET status = ? WHERE id = ?', [status, id])
      if (!result.affectedRows) return null
      return this.findById(id)
    },
  }
}

const defaultUserModel = createUserModel(pool)
export default defaultUserModel
