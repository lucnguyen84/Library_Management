import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { OAuth2Client } from 'google-auth-library'
import { assertRequiredEnv, env } from '../src/config/env.js'
import { sendRegistrationEmail } from '../src/services/registrationOtp.js'
import { createApp } from '../src/app.js'
import { connectOnStartup, mysqlLimit } from '../src/config/db.js'

test('MySQL retries concurrent limits only, never hourly or unidentified limits', async () => {
  for (const resource of ['max_user_connections', 'max_connections_per_hour', 'max_questions', 'unknown']) {
    const error = Object.assign(new Error(), {
      code: 'ER_USER_LIMIT_REACHED', sqlMessage: `User 'example' has exceeded the '${resource}' resource`,
    })
    assert.equal(mysqlLimit(error), resource)
    const waits = []
    await assert.rejects(connectOnStartup(async () => { throw error }, ms => waits.push(ms)), error)
    assert.deepEqual(waits, resource === 'max_user_connections' ? [5e3, 10e3, 20e3, 40e3] : [])
  }
})

test('MySQL startup recovers from timeout and stops once connected', async () => {
  const waits = []
  let calls = 0
  await connectOnStartup(async () => {
    if (++calls === 1) throw Object.assign(new Error(), { code: 'ETIMEDOUT' })
  }, ms => waits.push(ms))
  assert.equal(calls, 2)
  assert.deepEqual(waits, [1000])
})

test('MySQL startup bounds retries and fails immediately on invalid credentials', async () => {
  for (const [code, expected] of [['ETIMEDOUT', 5], ['ER_ACCESS_DENIED_ERROR', 1]]) {
    let calls = 0
    await assert.rejects(connectOnStartup(async () => {
      calls++
      throw Object.assign(new Error(), { code })
    }, () => {}), { code })
    assert.equal(calls, expected)
  }
})

const production = {
  NODE_ENV: 'production', RENDER: 'true', JWT_SECRET: 'x'.repeat(48),
  DB_HOST: 'db.example.org', DB_USER: 'app', DB_NAME: 'library', DB_PASSWORD: 'test',
  DB_PORT: '3306', DB_SSL: 'true', CORS_ORIGIN: 'https://library.example.org',
  GOOGLE_CLIENT_ID: 'demo.apps.googleusercontent.com', GEMINI_API_KEY: 'test', GEMINI_MODEL: 'test',
  GMAIL_CLIENT_ID: 'test', GMAIL_CLIENT_SECRET: 'test', GMAIL_REFRESH_TOKEN: 'test', GMAIL_USER: 'sender@example.org',
}

test('Render requires TLS, an explicit HTTPS frontend and email configuration', () => {
  assert.doesNotThrow(() => assertRequiredEnv(production))
  for (const invalid of [{ CORS_ORIGIN: '*' }, { CORS_ORIGIN: 'https://example.org/page' },
    { CORS_ORIGIN: 'http://example.org' }, { JWT_SECRET: 'short' }, { DB_SSL: 'false' },
    { DB_PORT: 'not-a-port' }, { GMAIL_REFRESH_TOKEN: '' }]) {
    assert.throws(() => assertRequiredEnv({ ...production, ...invalid }))
  }
})

test('OTP uses HTTPS on Render for registration and recovery and reports delivery errors', async t => {
  t.mock.method(OAuth2Client.prototype, 'getAccessToken', async () => ({ token: 'dummy' }))
  for (const key of ['RENDER', 'GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN', 'GMAIL_USER']) {
    const old = process.env[key]
    process.env[key] = production[key]
    t.after(() => {
      if (old === undefined) delete process.env[key]
      else process.env[key] = old
    })
  }
  const sent = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const mime = Buffer.from(JSON.parse(init.body).raw, 'base64url').toString()
    sent.push({ url, mime, auth: init.headers.Authorization })
    return Response.json({}, { status: sent.length < 3 ? 201 : 429 })
  })
  await sendRegistrationEmail('reader@example.org', '012345')
  await sendRegistrationEmail('reader@example.org', '654321', 'Đặt lại mật khẩu')
  assert.equal(sent[0].url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send')
  assert.equal(sent[0].auth, 'Bearer dummy')
  for (const [i, { mime }] of sent.entries()) {
    assert.ok(mime.includes(production.GMAIL_USER))
    assert.match(mime, /To: reader@example.org/)
    const body = mime.split('\r\n\r\n')[1]
    const content = /encoding: base64/i.test(mime) ? Buffer.from(body, 'base64').toString() : body.replace(/=\r\n/g, '')
    assert.ok(content.includes(i ? '654321' : '012345'))
  }
  await assert.rejects(sendRegistrationEmail('reader@example.org', '000001'), { statusCode: 503 })
})

test('production allows Vercel preflight and limits repeated requests on one IP', async t => {
  const mode = env.NODE_ENV
  env.NODE_ENV = 'production'
  const app = createApp({ corsOrigin: production.CORS_ORIGIN, jwtSecret: production.JWT_SECRET })
  env.NODE_ENV = mode
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const api = 'http://127.0.0.1:' + server.address().port + '/api'
  for (const origin of [production.CORS_ORIGIN, 'https://other.example.org']) {
    const preflight = await fetch(api + '/auth/profile', { method: 'OPTIONS',
      headers: { origin, 'Access-Control-Request-Method': 'PATCH', 'Access-Control-Request-Headers': 'authorization' } })
    assert.equal(preflight.headers.get('access-control-allow-origin') === origin, origin === production.CORS_ORIGIN)
  }
  for (let i = 0; i < 7; i++) {
    const result = await fetch(api + '/auth/password-reset/request', { method: 'POST' })
    assert.equal(result.status, i < 6 ? 400 : 429)
  }
  assert.equal((await fetch(api + '/health')).status, 200)
})
