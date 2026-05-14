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

  // Backend rejects DELETE on ACTIVE products with HTTP 422. Transition to
  // INACTIVE (or RETIRED) via this endpoint first, then call delete().
  // Status is a query-string param on the backend, not a body field.
  changeStatus: (id, status) =>
    axiosClient.patch(`${BASE}/${id}/status`, null, { params: { status } }),

  delete: (id) => axiosClient.delete(`${BASE}/${id}`),

  getInterestRules: (productId) =>
    axiosClient.get(`${BASE}/${productId}/interest-rules`),
  // 404 when no active rule yet — silent so a product without a rate
  // doesn't flood toasts on every page load.
  getCurrentInterestRule: (productId) =>
    axiosClient.get(`${BASE}/${productId}/interest-rules/current`, { silent: true }),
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
