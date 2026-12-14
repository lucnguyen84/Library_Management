import express from 'express'
import { answerReader } from './services/readingAssistant.js'
import cors from 'cors'
import { env } from './config/env.js'
import defaultUserModel from './models/userModel.js'
import defaultCatalogModel from './models/catalogModel.js'
import { createAuthService } from './services/authService.js'
import { createCatalogService } from './services/catalogService.js'
import { createAdminUserService } from './services/adminUserService.js'
import { createAuthController } from './controllers/authController.js'
import { createCatalogController } from './controllers/catalogController.js'
import { createAdminUserController } from './controllers/adminUserController.js'
import { createAuthenticate, createOptionalAuthenticate } from './middlewares/authMiddleware.js'
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js'
import { createAuthRouter } from './routes/authRoutes.js'
import { createLibraryReadRouter } from './routes/libraryReadRoutes.js'
import { createMemberRouter } from './routes/memberRoutes.js'
import { createLibrarianRouter } from './routes/librarianRoutes.js'
import { createAdminRouter } from './routes/adminRoutes.js'
import {
  createAuthorRouter,
  createBookRouter,
  createCategoryRouter,
} from './routes/catalogRoutes.js'

/**
 * Expands comma-separated CORS origins and includes localhost/127.0.0.1 loopback counterparts.
 */
function resolveCorsOrigins(rawOrigin) {
  if (Array.isArray(rawOrigin)) return rawOrigin
  const origins = String(rawOrigin || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)

  const expanded = new Set(origins)
  for (const origin of origins) {
    if (origin.includes('://localhost:')) {
      expanded.add(origin.replace('://localhost:', '://127.0.0.1:'))
    } else if (origin.includes('://127.0.0.1:')) {
      expanded.add(origin.replace('://127.0.0.1:', '://localhost:'))
    }
  }

  const list = Array.from(expanded)
  if (list.length === 0) return false
  return list.length === 1 ? list[0] : list
}

/**
 * Constructs and configures the Express application (supports dependency injection for tests).
 */
export function createApp({
  userModel = defaultUserModel,
  catalogModel = defaultCatalogModel,
  jwtSecret = env.JWT_SECRET,
  jwtExpiresIn = env.JWT_EXPIRES_IN,
  corsOrigin = env.CORS_ORIGIN,
  googleClientId = env.GOOGLE_CLIENT_ID,
  verifyGoogleToken,
  sendEmail,
  now,
} = {}) {
  const app = express()

  app.use(cors({ origin: resolveCorsOrigins(corsOrigin) }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true })
  })

  const authService = createAuthService({
    userModel,
    jwtSecret,
    jwtExpiresIn,
    googleClientId,
    verifyGoogleToken,
    sendEmail,
    now,
  })
  const authController = createAuthController(authService)
  const authenticate = createAuthenticate({ userModel, jwtSecret })
  const optionalAuthenticate = createOptionalAuthenticate({ userModel, jwtSecret })

  app.post('/api/reading-assistant', optionalAuthenticate, async (req, res, next) => {
    try {
      res.json(await answerReader(req.body, catalogModel, req.auth?.role ?? 'guest'))
    } catch (error) { next(error) }
  })

  const catalogService = createCatalogService({ catalogModel })
  const catalogController = createCatalogController(catalogService)

  const adminUserService = createAdminUserService({ userModel })
  const adminUserController = createAdminUserController(adminUserService)

  app.use('/api/auth', createAuthRouter({ authController, authenticate }))
  app.use('/api/books', createBookRouter({ catalogController, optionalAuthenticate }))
  app.use('/api/categories', createCategoryRouter({ catalogController }))
  app.use('/api/authors', createAuthorRouter({ catalogController }))

  app.use('/api', createLibraryReadRouter(authenticate))
  app.use('/api', createMemberRouter(authenticate))
  app.use('/api', createLibrarianRouter(authenticate))
  app.use('/api', createAdminRouter({ adminUserController, authenticate }))

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
