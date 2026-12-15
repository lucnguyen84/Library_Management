// Vite's local /api proxy does not run on Vercel.
const url = process.env.VITE_API_BASE_URL
if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:' ||
    !/^https:\/\/[a-z0-9.-]+\/api\/?$/i.test(url) || /^(localhost|127\.)/.test(new URL(url).hostname)) {
  throw new Error('VITE_API_BASE_URL phải có dạng https://ten-api.onrender.com/api')
}
if (!process.env.VITE_GOOGLE_CLIENT_ID?.trim().endsWith('.apps.googleusercontent.com')) {
  throw new Error('Thiếu VITE_GOOGLE_CLIENT_ID của Google OAuth Web trên Vercel.')
}
