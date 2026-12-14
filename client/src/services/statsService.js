import { apiRequest } from './apiClient'

export const statsService = {
  getOverview(params, signal) {
    return apiRequest('/stats/overview', { params, signal })
  },
}
