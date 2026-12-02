import { afterEach, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import bcrypt from 'bcryptjs'
import { createApp } from '../src/app.js'
import { AppError } from '../src/utils/appError.js'

const TEST_JWT_SECRET = 'test-secret-for-auth-suite-at-least-32-chars'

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
        role: 'member',
        status: 'active',
        created_at: now,
        updated_at: now,
      }
      rows.push(created)
      return created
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

describe('Auth API (/api/auth)', () => {
  let server
  let baseUrl
  let userModel

  beforeEach(async () => {
    const lockedHash = await bcrypt.hash('LockedPass1!', 10)
    userModel = createFakeUserModel([
      {
        id: 1,
        full_name: 'Locked Member',
        email: 'locked@example.com',
        password_hash: lockedHash,
        phone: null,
        role: 'member',
        status: 'locked',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 2,
        full_name: 'Seed Placeholder Admin',
        email: 'admin@demo.invalid',
        password_hash: '!',
        phone: null,
        role: 'admin',
        status: 'locked',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 3,
        full_name: 'Lê Thu Hà',
        email: 'librarian@library.local',
        password_hash: lockedHash,
        phone: '0912 345 678',
        role: 'librarian',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ])

    const fakeGoogleTokens = {
      'token-new-user': { email: 'newgoogle@example.com', full_name: 'Google Reader' },
      'token-existing-librarian': { email: 'librarian@library.local', full_name: 'Lê Thu Hà (Google)' },
      'token-locked-user': { email: 'locked@example.com', full_name: 'Locked Member' },
    }

    const app = createApp({
      userModel,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
      verifyGoogleToken: async (credential) => {
        const profile = fakeGoogleTokens[credential]
        if (!profile) {
          throw new AppError('Xác thực Google không hợp lệ hoặc đã hết hạn.', 401)
        }
        return profile
      },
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

  it('POST /api/auth/register creates member with hashed password and ignores injected role', async () => {
    const { status, data } = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: '  Nguyễn Văn A  ',
        email: 'NguyenVanA@Example.COM',
        password: 'Password123',
        phone: '  0912 345 678  ',
        role: 'admin',
        status: 'locked',
      },
    })

    assert.equal(status, 201)
    assert.ok(data.token)
    assert.equal(data.user.full_name, 'Nguyễn Văn A')
    assert.equal(data.user.email, 'nguyenvana@example.com')
    assert.equal(data.user.phone, '0912 345 678')
    assert.equal(data.user.role, 'member')
    assert.equal(data.user.status, 'active')
    assert.equal('password_hash' in data.user, false)

    const stored = await userModel.findByEmail('nguyenvana@example.com')
    assert.ok(stored)
    assert.notEqual(stored.password_hash, 'Password123')
    assert.ok(stored.password_hash.startsWith('$2'))
    assert.equal(await bcrypt.compare('Password123', stored.password_hash), true)
  })

  it('POST /api/auth/register rejects duplicate email (case-insensitive) with 409', async () => {
    await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'User One',
        email: 'dup@example.com',
        password: 'Password123',
      },
    })

    const { status, data } = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'User Two',
        email: 'DUP@Example.com',
        password: 'Password456',
      },
    })

    assert.equal(status, 409)
    assert.match(data.message, /đã được đăng ký/i)
  })

  it('POST /api/auth/register rejects invalid inputs with 400 and field errors', async () => {
    const { status, data } = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: '   ',
        email: 'not-an-email',
        password: '123',
        phone: 'abc',
      },
    })

    assert.equal(status, 400)
    assert.ok(data.errors)
    assert.ok(data.errors.full_name)
    assert.ok(data.errors.email)
    assert.ok(data.errors.password)
    assert.ok(data.errors.phone)
  })

  it('POST /api/auth/login succeeds with valid credentials and omits password_hash', async () => {
    await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Reader Login',
        email: 'reader@example.com',
        password: 'Secret123',
      },
    })

    const { status, data } = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: {
        email: '  READER@example.com ',
        password: 'Secret123',
      },
    })

    assert.equal(status, 200)
    assert.ok(data.token)
    assert.equal(data.user.email, 'reader@example.com')
    assert.equal('password_hash' in data.user, false)
  })

  it('POST /api/auth/login rejects wrong password, missing user, and placeholder hash with 401', async () => {
    await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Reader Test',
        email: 'test@example.com',
        password: 'Secret123',
      },
    })

    const wrongPw = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'test@example.com', password: 'WrongPassword' },
    })
    assert.equal(wrongPw.status, 401)

    const missingUser = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'nobody@example.com', password: 'Secret123' },
    })
    assert.equal(missingUser.status, 401)

    const placeholderHash = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@demo.invalid', password: 'any-password' },
    })
    assert.equal(placeholderHash.status, 401)
  })

  it('POST /api/auth/login returns 403 for locked account with correct password and 401 for wrong password', async () => {
    const wrongPw = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'locked@example.com', password: 'WrongPassword' },
    })
    assert.equal(wrongPw.status, 401)

    const correctPw = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'locked@example.com', password: 'LockedPass1!' },
    })
    assert.equal(correctPw.status, 403)
    assert.match(correctPw.data.message, /bị khóa/i)
  })

  it('GET /api/auth/me validates Bearer token and rejects locked or missing sessions', async () => {
    const unauth = await requestJson(baseUrl, '/api/auth/me')
    assert.equal(unauth.status, 401)

    const badToken = await requestJson(baseUrl, '/api/auth/me', {
      token: 'invalid.jwt.token',
    })
    assert.equal(badToken.status, 401)

    const reg = await requestJson(baseUrl, '/api/auth/register', {
      method: 'POST',
      body: {
        full_name: 'Active User',
        email: 'active@example.com',
        password: 'Password123',
      },
    })

    const meRes = await requestJson(baseUrl, '/api/auth/me', {
      token: reg.data.token,
    })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.user.email, 'active@example.com')
    assert.equal('password_hash' in meRes.data.user, false)

    // Simulate admin locking the account after token issuance
    const stored = await userModel.findById(reg.data.user.id)
    stored.status = 'locked'

    const lockedMe = await requestJson(baseUrl, '/api/auth/me', {
      token: reg.data.token,
    })
    assert.equal(lockedMe.status, 403)
  })

  it('POST /api/auth/logout returns 200 ok', async () => {
    const { status, data } = await requestJson(baseUrl, '/api/auth/logout', {
      method: 'POST',
    })
    assert.equal(status, 200)
    assert.equal(data.ok, true)
  })

  it('POST /api/auth/google rejects missing or invalid credential', async () => {
    const missing = await requestJson(baseUrl, '/api/auth/google', {
      method: 'POST',
      body: { credential: '   ' },
    })
    assert.equal(missing.status, 400)

    const invalid = await requestJson(baseUrl, '/api/auth/google', {
      method: 'POST',
      body: { credential: 'bad-google-token' },
    })
    assert.equal(invalid.status, 401)
  })

  it('POST /api/auth/google creates new active member with bcrypt hash and valid JWT', async () => {
    const { status, data } = await requestJson(baseUrl, '/api/auth/google', {
      method: 'POST',
      body: { credential: 'token-new-user' },
    })

    assert.equal(status, 200)
    assert.ok(data.token)
    assert.equal(data.user.email, 'newgoogle@example.com')
    assert.equal(data.user.full_name, 'Google Reader')
    assert.equal(data.user.role, 'member')
    assert.equal(data.user.status, 'active')
    assert.equal(data.user.phone, null)
    assert.equal('password_hash' in data.user, false)

    const stored = await userModel.findByEmail('newgoogle@example.com')
    assert.ok(stored)
    assert.ok(stored.password_hash.startsWith('$2'))

    const meRes = await requestJson(baseUrl, '/api/auth/me', { token: data.token })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.user.id, data.user.id)
  })

  it('POST /api/auth/google preserves existing user role and rejects locked accounts', async () => {
    const librarianRes = await requestJson(baseUrl, '/api/auth/google', {
      method: 'POST',
      body: { credential: 'token-existing-librarian' },
    })
    assert.equal(librarianRes.status, 200)
    assert.equal(librarianRes.data.user.id, 3)
    assert.equal(librarianRes.data.user.role, 'librarian')

    const allWithEmail = userModel.rows.filter((u) => u.email === 'librarian@library.local')
    assert.equal(allWithEmail.length, 1)

    const lockedRes = await requestJson(baseUrl, '/api/auth/google', {
      method: 'POST',
      body: { credential: 'token-locked-user' },
    })
    assert.equal(lockedRes.status, 403)
    assert.match(lockedRes.data.message, /bị khóa/i)
  })
})

describe('Google Auth configuration check', () => {
  it('POST /api/auth/google returns 503 when GOOGLE_CLIENT_ID is not configured', async () => {
    const userModel = createFakeUserModel()
    const app = createApp({
      userModel,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
      googleClientId: '',
    })

    const srv = http.createServer(app)
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve))
    try {
      const { port } = srv.address()
      const { status, data } = await requestJson(`http://127.0.0.1:${port}`, '/api/auth/google', {
        method: 'POST',
        body: { credential: 'some-token' },
      })
      assert.equal(status, 503)
      assert.match(data.message, /GOOGLE_CLIENT_ID/i)
    } finally {
      await new Promise((resolve) => srv.close(resolve))
    }
  })

  it('OPTIONS /api/auth/google allows both localhost and 127.0.0.1 dev origins', async () => {
    const app = createApp({
      userModel: createFakeUserModel(),
      jwtSecret: TEST_JWT_SECRET,
      corsOrigin: 'http://localhost:5173',
    })

    const srv = http.createServer(app)
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve))
    try {
      const { port } = srv.address()
      const base = `http://127.0.0.1:${port}`
      for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173']) {
        const res = await fetch(`${base}/api/auth/google`, {
          method: 'OPTIONS',
          headers: {
            Origin: origin,
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'content-type',
          },
        })
        assert.equal(res.status, 204)
        assert.equal(res.headers.get('access-control-allow-origin'), origin)
      }
    } finally {
      await new Promise((resolve) => srv.close(resolve))
    }
  })
})
