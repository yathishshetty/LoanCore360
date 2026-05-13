import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: product-service. Gateway uses discovery locator → prefix with
// SERVICE.PRODUCT (= /product-service).
const BASE = `${SERVICE.PRODUCT}/api/v1/loan-products`;

export const productApi = {
  getAll: (params) => axiosClient.get(BASE, { params }),
  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  create: (data) => axiosClient.post(BASE, data),
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),
  delete: (id) => axiosClient.delete(`${BASE}/${id}`),

  getInterestRules: (productId) =>
    axiosClient.get(`${BASE}/${productId}/interest-rules`),
  addInterestRule: (productId, data) =>
    axiosClient.post(`${BASE}/${productId}/interest-rules`, data),

  getChargeRules: (productId) =>
    axiosClient.get(`${BASE}/${productId}/charge-rules`),
  addChargeRule: (productId, data) =>
    axiosClient.post(`${BASE}/${productId}/charge-rules`, data),
};

// Alias for components that import { interestRuleApi } directly.
export const interestRuleApi = {
  current: (productId) => productApi.getInterestRules(productId),
  add: (productId, data) => productApi.addInterestRule(productId, data),
};
