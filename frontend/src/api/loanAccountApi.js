import axiosClient from './axiosClient';

export const loanAccountApi = {
  getAll: (params) => axiosClient.get('/loan-accounts', { params }),
  getById: (id) => axiosClient.get(`/loan-accounts/${id}`),
  getByCustomer: (customerId) => axiosClient.get(`/loan-accounts/customer/${customerId}`),
  create: (data) => axiosClient.post('/loan-accounts', data),
  close: (id) => axiosClient.post(`/loan-accounts/${id}/close`),
  // Disbursement
  disburse: (loanAccountId, data) =>
    axiosClient.post(`/loan-accounts/${loanAccountId}/disburse`, data),
  getDisbursements: (loanAccountId) =>
    axiosClient.get(`/loan-accounts/${loanAccountId}/disbursements`),
};
