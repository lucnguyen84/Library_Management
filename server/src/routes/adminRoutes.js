import { Router } from 'express'
import { authorize } from '../middlewares/authMiddleware.js'

/**
 * Builds Admin-only user management routes mounted under /api.
 */
export function createAdminRouter({ adminUserController, authenticate }) {
  const router = Router()
  const adminOnly = authorize('admin')

  router.post('/users', authenticate, adminOnly, adminUserController.createUser)
  router.patch('/users/:id/role', authenticate, adminOnly, adminUserController.updateUserRole)
  router.patch('/users/:id/status', authenticate, adminOnly, adminUserController.updateUserStatus)

  return router
}
