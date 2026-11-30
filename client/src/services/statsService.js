import { apiRequest } from './apiClient'

export const statsService = {
  getOverview() {
    return apiRequest('/stats/overview')
  },
}
