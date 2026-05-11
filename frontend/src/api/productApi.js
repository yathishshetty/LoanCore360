import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.PRODUCT}/api/v1/loan-products`;

export const productApi = {
  create: (data) => axiosClient.post(BASE, data),
  // GET ?page=&size=
  getAll: (params = {}) => axiosClient.get(BASE, { params }),
  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  getFull: (id) => axiosClient.get(`${BASE}/${id}/full`),
  getByCategory: (category) =>
    axiosClient.get(`${BASE}/by-category`, { params: { category } }),
  getByStatus: (status) =>
    axiosClient.get(`${BASE}/by-status`, { params: { status } }),
  getEligible: (amount, tenureMonths) =>
    axiosClient.get(`${BASE}/eligible`, { params: { amount, tenureMonths } }),
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),
  updateStatus: (id, status) =>
    axiosClient.patch(`${BASE}/${id}/status`, null, { params: { status } }),
  delete: (id) => axiosClient.delete(`${BASE}/${id}`),
};

export const interestRuleApi = {
  // POST /api/v1/loan-products/{productId}/interest-rules
  add: (productId, data) =>
    axiosClient.post(`${BASE}/${productId}/interest-rules`, data),
  list: (productId) => axiosClient.get(`${BASE}/${productId}/interest-rules`),
  current: (productId) =>
    axiosClient.get(`${BASE}/${productId}/interest-rules/current`),
  update: (productId, ruleId, data) =>
    axiosClient.put(`${BASE}/${productId}/interest-rules/${ruleId}`, data),
  close: (productId, ruleId, payload) =>
    axiosClient.patch(`${BASE}/${productId}/interest-rules/${ruleId}/close`, payload),
  delete: (productId, ruleId) =>
    axiosClient.delete(`${BASE}/${productId}/interest-rules/${ruleId}`),
};

export const chargeRuleApi = {
  add: (productId, data) =>
    axiosClient.post(`${BASE}/${productId}/charge-rules`, data),
  list: (productId) => axiosClient.get(`${BASE}/${productId}/charge-rules`),
  getByType: (productId, chargeType) =>
    axiosClient.get(`${BASE}/${productId}/charge-rules/by-type`, {
      params: { chargeType },
    }),
  update: (productId, chargeId, data) =>
    axiosClient.put(`${BASE}/${productId}/charge-rules/${chargeId}`, data),
  delete: (productId, chargeId) =>
    axiosClient.delete(`${BASE}/${productId}/charge-rules/${chargeId}`),
};
