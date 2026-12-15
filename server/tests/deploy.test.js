import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { assertRequiredEnv, env } from '../src/config/env.js'
import { sendRegistrationEmail } from '../src/services/registrationOtp.js'
import { createApp } from '../src/app.js'

const production = {
  NODE_ENV: 'production', RENDER: 'true', JWT_SECRET: 'x'.repeat(48),
  DB_HOST: 'db.example.org', DB_USER: 'app', DB_NAME: 'library', DB_PASSWORD: 'test',
  DB_PORT: '3306', DB_SSL: 'true', CORS_ORIGIN: 'https://library.example.org',
  GOOGLE_CLIENT_ID: 'demo.apps.googleusercontent.com', GEMINI_API_KEY: 'test', GEMINI_MODEL: 'test',
  BREVO_API_KEY: 'test', MAIL_FROM: 'sender@example.org',
}

test('Render requires TLS, an explicit HTTPS frontend and email configuration', () => {
  assert.doesNotThrow(() => assertRequiredEnv(production))
  for (const invalid of [{ CORS_ORIGIN: '*' }, { CORS_ORIGIN: 'https://example.org/page' },
    { CORS_ORIGIN: 'http://example.org' }, { JWT_SECRET: 'short' }, { DB_SSL: 'false' },
    { DB_PORT: 'not-a-port' }, { BREVO_API_KEY: '' }]) {
    assert.throws(() => assertRequiredEnv({ ...production, ...invalid }))
  }
})

test('OTP uses HTTPS on Render for registration and recovery and reports delivery errors', async t => {
  for (const key of ['RENDER', 'BREVO_API_KEY', 'MAIL_FROM']) {
    const old = process.env[key]
    process.env[key] = production[key]
    t.after(() => {
      if (old === undefined) delete process.env[key]
      else process.env[key] = old
    })
  }
  const sent = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body) })
    return Response.json({}, { status: sent.length < 3 ? 201 : 429 })
  })
  await sendRegistrationEmail('reader@example.org', '012345')
  await sendRegistrationEmail('reader@example.org', '654321', 'Đặt lại mật khẩu')
  assert.equal(sent[0].url, 'https://api.brevo.com/v3/smtp/email')
  assert.equal(sent[0].body.sender.email, production.MAIL_FROM)
  assert.match(sent[0].body.textContent, /012345/)
  assert.equal(sent[1].body.subject, 'Đặt lại mật khẩu')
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
