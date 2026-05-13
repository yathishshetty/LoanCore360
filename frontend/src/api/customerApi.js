import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: loan-app-mngmt-service. Gateway uses discovery locator → prefix
// with SERVICE.LOAN_APP (= /loancore360-m22).
const BASE = `${SERVICE.LOAN_APP}/api/v1/customers`;

export const customerApi = {
  getAll: (params) => axiosClient.get(BASE, { params }),
  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  create: (data) => axiosClient.post(BASE, data),
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),
  delete: (id) => axiosClient.delete(`${BASE}/${id}`),

  // Backend signature: PATCH /api/v1/customers/{id}/kyc
  updateKyc: (id, kycStatus) =>
    axiosClient.patch(`${BASE}/${id}/kyc`, { kycStatus }),

  // Derived count — backend has no /count endpoint, compute from list.
  getCount: async () => {
    const data = await axiosClient.get(BASE, { silent: true });
    return Array.isArray(data) ? data.length : (data?.content?.length || 0);
  },
};
