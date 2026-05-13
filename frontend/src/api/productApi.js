import axiosClient from './axiosClient';

// Backend: product-service (gateway: /api/v1/loan-products/**)
// Controllers: LoanProductController, InterestRuleController, ChargeRuleController
export const productApi = {
  getAll: (params) => axiosClient.get('/api/v1/loan-products', { params }),
  getById: (id) => axiosClient.get(`/api/v1/loan-products/${id}`),
  create: (data) => axiosClient.post('/api/v1/loan-products', data),
  update: (id, data) => axiosClient.put(`/api/v1/loan-products/${id}`, data),
  delete: (id) => axiosClient.delete(`/api/v1/loan-products/${id}`),

  // Interest rules — nested under loan-products
  getInterestRules: (productId) =>
    axiosClient.get(`/api/v1/loan-products/${productId}/interest-rules`),
  addInterestRule: (productId, data) =>
    axiosClient.post(`/api/v1/loan-products/${productId}/interest-rules`, data),

  // Charge rules — nested under loan-products
  getChargeRules: (productId) =>
    axiosClient.get(`/api/v1/loan-products/${productId}/charge-rules`),
  addChargeRule: (productId, data) =>
    axiosClient.post(`/api/v1/loan-products/${productId}/charge-rules`, data),
};

// Alias for components that import { interestRuleApi } directly.
export const interestRuleApi = {
  current: (productId) => productApi.getInterestRules(productId),
  add: (productId, data) => productApi.addInterestRule(productId, data),
};
