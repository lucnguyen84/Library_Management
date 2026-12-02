/**
 * Creates Express route handlers for authentication endpoints.
 */
export function createAuthController(authService) {
  return {
    async register(req, res, next) {
      try {
        const result = await authService.register(req.body)
        res.status(201).json(result)
      } catch (err) {
        next(err)
      }
    },

    async login(req, res, next) {
      try {
        const result = await authService.login(req.body)
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async googleLogin(req, res, next) {
      try {
        const result = await authService.loginWithGoogle(req.body)
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async me(req, res, next) {
      try {
        const result = await authService.getCurrentUser(req.auth.userId)
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    logout(_req, res) {
      res.status(200).json({ ok: true, message: 'Đăng xuất thành công.' })
    },
  }
}
