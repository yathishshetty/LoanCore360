import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = SERVICE.LOAN_SERVICING;

export const repaymentApi = {
  // POST /api/v1/repayments
  create: (data) => axiosClient.post(`${BASE}/api/v1/repayments`, data),
  // GET /api/v1/repayments/loan/{loanAccountId}
  getByLoan: (loanAccountId) =>
    axiosClient.get(`${BASE}/api/v1/repayments/loan/${loanAccountId}`),
  // GET /api/v1/repayments/{repaymentId}
  getById: (id) => axiosClient.get(`${BASE}/api/v1/repayments/${id}`),
  // PATCH /api/v1/repayments/{repaymentId}/status
  updateStatus: (id, status) =>
    axiosClient.patch(`${BASE}/api/v1/repayments/${id}/status`, { status }),
  // GET /api/v1/repayments/loan/{loanAccountId}/total
  getTotal: (loanAccountId) =>
    axiosClient.get(`${BASE}/api/v1/repayments/loan/${loanAccountId}/total`),
};

export const scheduleApi = {
  // POST /api/v1/schedules/generate
  generate: (data) => axiosClient.post(`${BASE}/api/v1/schedules/generate`, data),
  // GET /api/v1/schedules/loan/{loanAccountId}
  getByLoan: (loanAccountId) =>
    axiosClient.get(`${BASE}/api/v1/schedules/loan/${loanAccountId}`),
  // GET /api/v1/schedules/loan/{loanAccountId}/status/{status}
  getByLoanStatus: (loanAccountId, status) =>
    axiosClient.get(`${BASE}/api/v1/schedules/loan/${loanAccountId}/status/${status}`),
  // GET /api/v1/schedules/{scheduleId}
  getById: (id) => axiosClient.get(`${BASE}/api/v1/schedules/${id}`),
  // PATCH /api/v1/schedules/{scheduleId}/status
  updateStatus: (id, status) =>
    axiosClient.patch(`${BASE}/api/v1/schedules/${id}/status`, { status }),
  // POST /api/v1/schedules/mark-overdue
  markOverdue: () => axiosClient.post(`${BASE}/api/v1/schedules/mark-overdue`),
};

export const accrualApi = {
  // POST /api/v1/accruals
  create: (data) => axiosClient.post(`${BASE}/api/v1/accruals`, data),
  // GET /api/v1/accruals/loan/{loanAccountId}
  getByLoan: (loanAccountId) =>
    axiosClient.get(`${BASE}/api/v1/accruals/loan/${loanAccountId}`),
  // GET /api/v1/accruals/{accrualId}
  getById: (id) => axiosClient.get(`${BASE}/api/v1/accruals/${id}`),
  // GET /api/v1/accruals/loan/{loanAccountId}/total
  getTotal: (loanAccountId) =>
    axiosClient.get(`${BASE}/api/v1/accruals/loan/${loanAccountId}/total`),
  // DELETE /api/v1/accruals/{accrualId}
  delete: (id) => axiosClient.delete(`${BASE}/api/v1/accruals/${id}`),
};
