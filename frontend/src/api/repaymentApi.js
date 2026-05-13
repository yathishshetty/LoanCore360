import axiosClient from './axiosClient';

// Backend: loan-servicing-service
// Gateway routes: /api/v1/schedules/**, /api/v1/repayments/**, /api/v1/accruals/**
// Controllers: RepaymentScheduleController, RepaymentController, InterestAccrualController
export const repaymentApi = {
  // Schedule — backend: GET /api/v1/schedules/loan/{loanAccountId}
  getSchedule: (loanAccountId) =>
    axiosClient.get(`/api/v1/schedules/loan/${loanAccountId}`),

  // Backend: POST /api/v1/schedules/generate  (loanAccountId in body)
  generateSchedule: (loanAccountId) =>
    axiosClient.post('/api/v1/schedules/generate', { loanAccountId }),

  // Repayments — backend: GET /api/v1/repayments/loan/{loanAccountId}
  getRepayments: (loanAccountId) =>
    axiosClient.get(`/api/v1/repayments/loan/${loanAccountId}`),

  // Backend: POST /api/v1/repayments  (loanAccountId in body)
  recordRepayment: (loanAccountId, data) =>
    axiosClient.post('/api/v1/repayments', { loanAccountId, ...data }),

  // Interest accrual — backend: GET /api/v1/accruals/loan/{loanAccountId}
  getAccruals: (loanAccountId) =>
    axiosClient.get(`/api/v1/accruals/loan/${loanAccountId}`),

  // Backend: POST /api/v1/accruals  (loanAccountId in body)
  postAccrual: (loanAccountId, data) =>
    axiosClient.post('/api/v1/accruals', { loanAccountId, ...data }),
};

// Alias for components that import { scheduleApi } directly.
export const scheduleApi = {
  getByLoan: (loanAccountId) => repaymentApi.getSchedule(loanAccountId),
  generate: (loanAccountId) => repaymentApi.generateSchedule(loanAccountId),
};
