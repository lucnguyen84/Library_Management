import { Router } from 'express'

/**
 * Builds the /api/auth router.
 */
export function createAuthRouter({ authController, authenticate }) {
  const router = Router()

  router.post('/register', authController.register)
  router.post('/register/verify', authController.verifyRegistration)
  router.post('/register/cancel', authController.cancelRegistration)
  router.post('/login', authController.login)
  router.post('/password-reset/request', authController.requestReset)
  router.post('/password-reset/verify', authController.verifyReset)
  router.post('/password-reset/complete', authController.completeReset)
  router.post('/google', authController.googleLogin)
  router.post('/logout', authController.logout)
  router.get('/me', authenticate, authController.me)
  router.patch('/profile', authenticate, authController.updateProfile)
  router.patch('/password', authenticate, authController.changePassword)

  return router
}
