import axiosClient from './axiosClient';

// Backend: loan-app-mngmt-service (gateway: /api/v1/customers/**)
// Controller: CustomerController
export const customerApi = {
  getAll: (params) => axiosClient.get('/api/v1/customers', { params }),
  getById: (id) => axiosClient.get(`/api/v1/customers/${id}`),
  create: (data) => axiosClient.post('/api/v1/customers', data),
  update: (id, data) => axiosClient.put(`/api/v1/customers/${id}`, data),
  delete: (id) => axiosClient.delete(`/api/v1/customers/${id}`),

  // Backend signature: PATCH /api/v1/customers/{id}/kyc  (kycStatus is the query/body field)
  updateKyc: (id, kycStatus) =>
    axiosClient.patch(`/api/v1/customers/${id}/kyc`, { kycStatus }),
};
