/**
 * Creates Express route handlers for catalog endpoints.
 */
export function createCatalogController(catalogService) {
  return {
    async listBooks(req, res, next) {
      try {
        const result = await catalogService.getBooks(req.query)
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async getBookDetail(req, res, next) {
      try {
        const result = await catalogService.getBookDetail(req.params.id, req.user || null)
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async listCategories(_req, res, next) {
      try {
        const result = await catalogService.getCategories()
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },

    async listAuthors(_req, res, next) {
      try {
        const result = await catalogService.getAuthors()
        res.status(200).json(result)
      } catch (err) {
        next(err)
      }
    },
  }
}
