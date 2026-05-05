import axiosClient from './axiosClient';

export const collectionsApi = {
  getDelinquencyRecords: (params) =>
    axiosClient.get('/collections/delinquency', { params }),
  getDelinquencyByLoan: (loanAccountId) =>
    axiosClient.get(`/collections/delinquency/${loanAccountId}`),
  getOverdueAccounts: () => axiosClient.get('/collections/overdue'),
  // Actions
  recordAction: (loanAccountId, data) =>
    axiosClient.post(`/collections/${loanAccountId}/actions`, data),
  getActions: (loanAccountId) =>
    axiosClient.get(`/collections/${loanAccountId}/actions`),
  updateBucket: (loanAccountId, bucket) =>
    axiosClient.patch(`/collections/${loanAccountId}/bucket`, { bucket }),
};
