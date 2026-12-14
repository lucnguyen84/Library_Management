import { afterEach, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { signAccessToken } from '../src/utils/jwt.js'

const TEST_JWT_SECRET = 'test-secret-for-admin-suite-at-least-32-chars'

function createFakeUserModel(initialRows = []) {
  const rows = initialRows.map((r) => ({ ...r }))
  let nextId = rows.reduce((max, r) => Math.max(max, r.id), 0) + 1

  return {
    rows,
    async findByEmail(email) {
      return rows.find((u) => u.email.toLowerCase() === String(email).toLowerCase()) || null
    },
    async findById(id) {
      return rows.find((u) => u.id === Number(id)) || null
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
      if (rows.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
        const dupErr = new Error('Duplicate entry')
        dupErr.code = 'ER_DUP_ENTRY'
        throw dupErr
      }
      const now = new Date().toISOString()
      const created = {
        id: nextId++,
        full_name,
        email,
        password_hash,
        phone,
        role,
        status,
        created_at: now,
        updated_at: now,
      }
      rows.push(created)
      return created
    },
    async updateRole(id, role) {
      const user = rows.find((u) => u.id === Number(id))
      if (!user) return null
      user.role = role
      user.updated_at = new Date().toISOString()
      return user
    },
    async updateStatus(id, status) {
      const user = rows.find((u) => u.id === Number(id))
      if (!user) return null
      user.status = status
      user.updated_at = new Date().toISOString()
      return user
    },
  }
}

async function requestJson(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const data = await res.json()
  return { status: res.status, data }
}

describe('Admin User Management API (/api/users)', () => {
  let server
  let baseUrl
  let userModel
  let adminToken
  let librarianToken
  let memberToken

  beforeEach(async () => {
    const hash = await bcrypt.hash('Pass1234!', 4)
    const now = new Date().toISOString()
    userModel = createFakeUserModel([
      {
        id: 1,
        full_name: 'Admin User',
        email: 'admin@library.local',
        password_hash: hash,
        phone: '0901 000 001',
        role: 'admin',
        status: 'active',
        created_at: now,
        updated_at: now,
      },
      {
        id: 2,
        full_name: 'Member User',
        email: 'member@library.local',
        password_hash: hash,
        phone: '0901 000 002',
        role: 'member',
        status: 'active',
        created_at: now,
        updated_at: now,
      },
      {
        id: 3,
        full_name: 'Librarian User',
        email: 'librarian@library.local',
        password_hash: hash,
        phone: '0901 000 003',
        role: 'librarian',
        status: 'active',
        created_at: now,
        updated_at: now,
      },
    ])

    adminToken = signAccessToken({ id: 1, role: 'admin' }, TEST_JWT_SECRET, '1h')
    memberToken = signAccessToken({ id: 2, role: 'member' }, TEST_JWT_SECRET, '1h')
    librarianToken = signAccessToken({ id: 3, role: 'librarian' }, TEST_JWT_SECRET, '1h')

    const app = createApp({
      userModel,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    })

    server = http.createServer(app)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    baseUrl = `http://127.0.0.1:${port}`
  })

  afterEach(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve))
    }
  })

  it('enforces RBAC: rejects unauthenticated (401), member/librarian on /users writes (403), and admin on librarian-only writes (403)', async () => {
    for (const req of [
      { path: '/api/users', method: 'POST', body: { full_name: 'X', email: 'x@x.com', password: 'Password1' } },
      { path: '/api/users/2/role', method: 'PATCH', body: { role: 'librarian' } },
      { path: '/api/users/2/status', method: 'PATCH', body: { status: 'locked' } },
    ]) {
      const unauth = await requestJson(baseUrl, req.path, { method: req.method, body: req.body })
      assert.equal(unauth.status, 401)

      const asMember = await requestJson(baseUrl, req.path, {
        method: req.method,
        body: req.body,
        token: memberToken,
      })
      assert.equal(asMember.status, 403)

      const asLibrarian = await requestJson(baseUrl, req.path, {
        method: req.method,
        body: req.body,
        token: librarianToken,
      })
      assert.equal(asLibrarian.status, 403)
    }

    const adminWriteCatalog = await requestJson(baseUrl, '/api/authors', {
      method: 'POST',
      body: { name: 'Should Be Forbidden' },
      token: adminToken,
    })
    assert.equal(adminWriteCatalog.status, 403)
  })

  it('POST /api/users creates librarian account with bcrypt hash and allows login', async () => {
    const res = await requestJson(baseUrl, '/api/users', {
      method: 'POST',
      token: adminToken,
      body: {
        full_name: '  Trần Thị Mai  ',
        email: 'ThuThu.Mai@Library.Local',
        phone: '0912 345 678',
        password: 'StaffPassword1!',
        role: 'librarian',
      },
    })

    assert.equal(res.status, 201)
    assert.equal(res.data.item.full_name, 'Trần Thị Mai')
    assert.equal(res.data.item.email, 'thuthu.mai@library.local')
    assert.equal(res.data.item.role, 'librarian')
    assert.equal(res.data.item.status, 'active')
    assert.equal('password_hash' in res.data.item, false)

    const stored = await userModel.findByEmail('thuthu.mai@library.local')
    assert.ok(stored.password_hash.startsWith('$2'))

    const loginRes = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'thuthu.mai@library.local', password: 'StaffPassword1!' },
    })
    assert.equal(loginRes.status, 200)
    assert.equal(loginRes.data.user.role, 'librarian')
  })

  it('POST /api/users validates duplicate email (409) and invalid fields (400)', async () => {
    const dup = await requestJson(baseUrl, '/api/users', {
      method: 'POST',
      token: adminToken,
      body: {
        full_name: 'Duplicate',
        email: 'MEMBER@library.local',
        password: 'Password123',
        role: 'member',
      },
    })
    assert.equal(dup.status, 409)

    const bad = await requestJson(baseUrl, '/api/users', {
      method: 'POST',
      token: adminToken,
      body: {
        full_name: '   ',
        email: 'bad-email',
        password: '123',
        role: 'superadmin',
      },
    })
    assert.equal(bad.status, 400)
    assert.ok(bad.data.errors.full_name)
    assert.ok(bad.data.errors.email)
    assert.ok(bad.data.errors.password)
    assert.ok(bad.data.errors.role)
  })

  it('PATCH /api/users/:id/role updates another user role and blocks self-demotion', async () => {
    const promoted = await requestJson(baseUrl, '/api/users/2/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'librarian' },
    })
    assert.equal(promoted.status, 200)
    assert.equal(promoted.data.item.role, 'librarian')

    const toAdmin = await requestJson(baseUrl, '/api/users/2/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'admin' },
    })
    assert.equal(toAdmin.status, 200)
    assert.equal(toAdmin.data.item.role, 'admin')

    const selfDemote = await requestJson(baseUrl, '/api/users/1/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'librarian' },
    })
    assert.equal(selfDemote.status, 403)
    assert.match(selfDemote.data.message, /tự hạ quyền/i)

    const invalidRole = await requestJson(baseUrl, '/api/users/2/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'owner' },
    })
    assert.equal(invalidRole.status, 400)

    const invalidId = await requestJson(baseUrl, '/api/users/abc/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'member' },
    })
    assert.equal(invalidId.status, 400)

    const notFound = await requestJson(baseUrl, '/api/users/999/role', {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'member' },
    })
    assert.equal(notFound.status, 404)
  })

  it('PATCH /api/users/:id/status locks/unlocks accounts, invalidates active session, and blocks self-lock', async () => {
    const locked = await requestJson(baseUrl, '/api/users/2/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'locked' },
    })
    assert.equal(locked.status, 200)
    assert.equal(locked.data.item.status, 'locked')

    const meWhileLocked = await requestJson(baseUrl, '/api/auth/me', { token: memberToken })
    assert.equal(meWhileLocked.status, 403)

    const loginWhileLocked = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'member@library.local', password: 'Pass1234!' },
    })
    assert.equal(loginWhileLocked.status, 403)

    const unlocked = await requestJson(baseUrl, '/api/users/2/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'active' },
    })
    assert.equal(unlocked.status, 200)
    assert.equal(unlocked.data.item.status, 'active')

    const loginAfterUnlock = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'member@library.local', password: 'Pass1234!' },
    })
    assert.equal(loginAfterUnlock.status, 200)

    const selfLock = await requestJson(baseUrl, '/api/users/1/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'locked' },
    })
    assert.equal(selfLock.status, 403)
    assert.match(selfLock.data.message, /tự khóa/i)

    const invalidStatus = await requestJson(baseUrl, '/api/users/2/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'deleted' },
    })
    assert.equal(invalidStatus.status, 400)

    const invalidId = await requestJson(baseUrl, '/api/users/abc/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'locked' },
    })
    assert.equal(invalidId.status, 400)

    const notFound = await requestJson(baseUrl, '/api/users/999/status', {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'locked' },
    })
    assert.equal(notFound.status, 404)
  })
})
