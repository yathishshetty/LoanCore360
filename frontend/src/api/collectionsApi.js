import axiosClient from './axiosClient';

// Backend: delinquency-collection-npa-service (gateway: /api/collections/**)
// Controllers: CollectionsController, AnalyticsInternalController
// Available backend endpoints:
//   POST   /api/collections/sync-status/{loanId}
//   POST   /api/collections/actions
//   GET    /api/collections/history/{loanId}
//   PATCH  /api/collections/resolve/{loanId}
//   GET    /api/collections/internal/analytics/overdue-report
export const collectionsApi = {
  // TODO[backend]: no GET /api/collections (list all delinquency records).
  // Closest is the overdue-report under internal/analytics.
  getDelinquencyRecords: (params) =>
    axiosClient.get('/api/collections/internal/analytics/overdue-report', { params }),

  // Backend: GET /api/collections/history/{loanId} returns delinquency history per loan
  getDelinquencyByLoan: (loanAccountId) =>
    axiosClient.get(`/api/collections/history/${loanAccountId}`),

  // Backend: GET /api/collections/overdue → List<DelinquencyResponseDTO>
  // Fields: loanId, dpd, currentBucket, accountStatus
  getOverdueAccounts: () =>
    axiosClient.get('/api/collections/overdue'),

  // Backend: POST /api/collections/actions  (loanAccountId in body)
  recordAction: (loanAccountId, data) =>
    axiosClient.post('/api/collections/actions', { loanAccountId, ...data }),

  // Backend: GET /api/collections/history/{loanId}  (history doubles as action log for now)
  getActions: (loanAccountId) =>
    axiosClient.get(`/api/collections/history/${loanAccountId}`),

  // TODO[backend]: no PATCH /api/collections/{loanId}/bucket endpoint.
  // Closest is POST /api/collections/sync-status/{loanId} which recomputes bucket from DPD.
  updateBucket: (loanAccountId) =>
    axiosClient.post(`/api/collections/sync-status/${loanAccountId}`),
};
