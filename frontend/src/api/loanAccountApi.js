import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: loan-account-and-disburse-service. Gateway uses discovery locator →
// prefix with SERVICE.LOAN_ACCOUNT (= /loanaccountanddisbursement, the
// lowercased eureka id).
const LA = `${SERVICE.LOAN_ACCOUNT}/loanaccount`;
const DB = `${SERVICE.LOAN_ACCOUNT}/disbursement`;

export const loanAccountApi = {
  getAll: () => axiosClient.get(LA),
  getById: (id) => axiosClient.get(`${LA}/${id}`),

  // TODO[backend]: no GET /loanaccount/customer/{customerId}.
  getByCustomer: () =>
    Promise.reject(
      new Error('GET /loanaccount/customer/{customerId} not implemented on backend yet.')
    ),

  create: (data) => axiosClient.post(`${LA}/create`, data),

  // Internal close — gateway routes through to /disbursement/internal/**.
  close: (id) => axiosClient.post(`${DB}/internal/${id}/close`),

  disburse: (loanAccountId, data) =>
    axiosClient.post(`${DB}/disburse`, { loanAccountId, ...data }),

  // TODO[backend]: no GET disbursement listing endpoint.
  getDisbursements: () =>
    Promise.reject(
      new Error('GET disbursements list not implemented on backend yet.')
    ),
};
