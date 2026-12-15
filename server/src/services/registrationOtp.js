import { randomInt, randomUUID, createHash, timingSafeEqual } from 'node:crypto'
import nodemailer from 'nodemailer'
import { AppError } from '../utils/appError.js'

const validity = 180_000

export async function sendRegistrationEmail(email, code, subject = 'Mã xác thực đăng ký thư viện') {
  const name = 'Thư viện công cộng'
  const text = `Mã xác thực của bạn là ${code}. Mã có hiệu lực trong 3 phút.`
  if (process.env.BREVO_API_KEY || process.env.RENDER) {
    const sender = process.env.MAIL_FROM?.trim()
    if (!sender || !process.env.BREVO_API_KEY) throw new AppError('Chưa cấu hình email xác thực.', 503)
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ sender: { name, email: sender }, to: [{ email }], subject, textContent: text }),
      })
      await response.body?.cancel()
      if (response.ok) return
      console.error('Brevo HTTP', response.status)
    } catch {
      console.error('Không thể kết nối Brevo.')
    }
    throw new AppError('Chưa gửi được email xác thực. Vui lòng thử lại.', 503)
  }
  const user = process.env.GMAIL_USER
  const pass = process.env.GMAIL_APP_PASSWORD
  if (!user || !pass) throw new AppError('Máy chủ chưa cấu hình Gmail để gửi mã xác thực.', 503)
  const mail = nodemailer.createTransport({
    service: 'gmail', auth: { user, pass }, connectionTimeout: 15000, socketTimeout: 30000,
  })
  try {
    await mail.sendMail({
      from: { name, address: user },
      to: email,
      subject,
      text,
    })
  } catch {
    throw new AppError('Chưa gửi được email xác thực. Vui lòng thử lại.', 503)
  }
}

function digest(id, code) {
  return createHash('sha256').update(id + code).digest()
}

export function createRegistrationOtp(sendEmail, now = Date.now) {
  const pending = new Map()
  const cooldown = new Map()
  return {
    async issue(member) {
      const { email } = member
      if ((cooldown.get(email)?.until || 0) > now()) {
        throw new AppError('Vui lòng chờ 3 phút từ lần gửi trước để yêu cầu mã mới.', 429)
      }
      const id = randomUUID()
      const code = String(randomInt(1_000_000)).padStart(6, '0')
      const slot = { until: Infinity }
      cooldown.set(email, slot)
      try {
        await sendEmail(email, code)
      } catch (error) {
        cooldown.delete(email)
        throw error
      }
      const expiresAt = now() + validity
      slot.until = expiresAt
      pending.set(id, { member, hash: digest(id, code), expiresAt, attempts: 5 })
      setTimeout(() => {
        pending.delete(id)
        if (cooldown.get(email) === slot) cooldown.delete(email)
      }, validity).unref()
      return { challengeId: id, expiresAt }
    },

    consume({ challengeId, code } = {}) {
      const entry = pending.get(challengeId)
      if (!entry || now() >= entry.expiresAt) {
        throw new AppError('Mã đã hết hiệu lực. Vui lòng yêu cầu mã mới.', 410)
      }
      if (typeof code !== 'string' || !/^\d{6}$/.test(code) ||
          !timingSafeEqual(entry.hash, digest(challengeId, code))) {
        if (--entry.attempts === 0) {
          pending.delete(challengeId)
          throw new AppError('Đã nhập sai 5 lần. Vui lòng đợi hết thời gian để gửi lại mã.', 429)
        }
        throw new AppError('Mã xác thực không đúng.', 400)
      }
      pending.delete(challengeId)
      return entry.member
    },

    cancel(id) {
      pending.delete(id)
    },
  }
}
