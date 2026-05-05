import axiosClient from './axiosClient';

export const repaymentApi = {
  // Schedule
  getSchedule: (loanAccountId) =>
    axiosClient.get(`/loan-accounts/${loanAccountId}/schedule`),
  generateSchedule: (loanAccountId) =>
    axiosClient.post(`/loan-accounts/${loanAccountId}/schedule/generate`),
  // Repayments
  getRepayments: (loanAccountId) =>
    axiosClient.get(`/loan-accounts/${loanAccountId}/repayments`),
  recordRepayment: (loanAccountId, data) =>
    axiosClient.post(`/loan-accounts/${loanAccountId}/repayments`, data),
  // Interest accrual
  getAccruals: (loanAccountId) =>
    axiosClient.get(`/loan-accounts/${loanAccountId}/accruals`),
  postAccrual: (loanAccountId, data) =>
    axiosClient.post(`/loan-accounts/${loanAccountId}/accruals`, data),
};
