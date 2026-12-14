import { Router } from 'express'

/**
 * Builds the /api/books router.
 */
export function createBookRouter({ catalogController, optionalAuthenticate }) {
  const router = Router()

  router.get('/', catalogController.listBooks)
  router.get('/:id', optionalAuthenticate, catalogController.getBookDetail)

  return router
}

/**
 * Builds the /api/categories router.
 */
export function createCategoryRouter({ catalogController }) {
  const router = Router()

  router.get('/', catalogController.listCategories)

  return router
}

/**
 * Builds the /api/authors router.
 */
export function createAuthorRouter({ catalogController }) {
  const router = Router()

  router.get('/', catalogController.listAuthors)

  return router
}
