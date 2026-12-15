/**
 * Creates Express route handlers for authentication endpoints.
 */
export function createAuthController(authService) {
  const resetHandler = method => async (req, res, next) => {
    try { res.json(await authService[method](req.body)) } catch (err) { next(err) }
  }
  return {
    requestReset: resetHandler('requestReset'),
    verifyReset: resetHandler('verifyReset'),
    completeReset: resetHandler('completeReset'),
    async register(req, res, next) {
      try {
        const result = await authService.register(req.body)
        res.status(202).json(result)
      } catch (err) {
        next(err)
      }
    },

    async verifyRegistration(req, res, next) {
      try {
        res.status(201).json(await authService.verifyRegistration(req.body))
      } catch (err) {
        next(err)
      }
    },

    cancelRegistration(req, res) {
      authService.cancelRegistration(req.body)
      res.sendStatus(204)
    },

    async updateProfile(req, res, next) {
      try {
        res.json(await authService.updateProfile(req.auth.userId, req.body, req.auth.googleProof))
      } catch (err) { next(err) }
    },

    async changePassword(req, res, next) {
      try {
        res.json(await authService.changePassword(req.auth.userId, req.body, req.auth.googleProof))
      } catch (err) { next(err) }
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
        const result = await authService.getCurrentUser(req.auth.userId, req.auth.googleProof)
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
