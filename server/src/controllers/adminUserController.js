/**
 * Creates Express route handlers for Admin account management endpoints.
 */
export function createAdminUserController(adminUserService) {
  return {
    async createUser(req, res, next) {
      try {
        const result = await adminUserService.createUser(req.body)
        res.status(201).json(result)
      } catch (err) {
        next(err)
      }
    },

    async updateUserRole(req, res, next) {
      try {
        const result = await adminUserService.updateUserRole(
          req.params.id,
          req.body?.role,
          req.auth.userId
        )
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async updateUserStatus(req, res, next) {
      try {
        const result = await adminUserService.updateUserStatus(
          req.params.id,
          req.body?.status,
          req.auth.userId
        )
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },
  }
}
