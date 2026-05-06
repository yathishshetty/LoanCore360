import axiosClient from './axiosClient';

export const collectionsApi = {
  // ── Display / dashboard data (mock-compatible, no direct backend counterpart) ──
  getDelinquencyRecords: (params) =>
    axiosClient.get('/collections/delinquency', { params }),
  getDelinquencyByLoan: (loanAccountId) =>
    axiosClient.get(`/collections/delinquency/${loanAccountId}`),
  getOverdueAccounts: () => axiosClient.get('/collections/overdue'),

  // ── Backend-aligned endpoints (delinquency-collection-npa-service) ─────────────

  // POST /api/collections/sync-status/{loanId}?dpd={dpd}
  // Updates the delinquency bucket for a loan based on days past due.
  syncStatus: (loanId, dpd) =>
    axiosClient.post(`/collections/sync-status/${loanId}`, null, {
      params: { dpd },
    }),

  // POST /api/collections/actions
  // Body: { loanAccountId, actionType (CALL|VISIT|EMAIL|NOTICE), notes }
  recordAction: (data) => axiosClient.post('/collections/actions', data),

  // GET /api/collections/history/{loanId}
  // Returns all CollectionAction records for a loan (throws 404 if none).
  getHistory: (loanId) => axiosClient.get(`/collections/history/${loanId}`),
};
