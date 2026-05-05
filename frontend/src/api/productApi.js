import axiosClient from './axiosClient';

export const productApi = {
  getAll: (params) => axiosClient.get('/products', { params }),
  getById: (id) => axiosClient.get(`/products/${id}`),
  create: (data) => axiosClient.post('/products', data),
  update: (id, data) => axiosClient.put(`/products/${id}`, data),
  delete: (id) => axiosClient.delete(`/products/${id}`),
  // Interest rules
  getInterestRules: (productId) => axiosClient.get(`/products/${productId}/interest-rules`),
  addInterestRule: (productId, data) =>
    axiosClient.post(`/products/${productId}/interest-rules`, data),
  // Charge rules
  getChargeRules: (productId) => axiosClient.get(`/products/${productId}/charge-rules`),
  addChargeRule: (productId, data) =>
    axiosClient.post(`/products/${productId}/charge-rules`, data),
};
