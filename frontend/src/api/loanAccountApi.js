import axiosClient from './axiosClient';

// Backend: loan-account-and-disburse-service (gateway: /loanaccount/**, /disbursement/**)
// Controllers: LoanAccountController, DisbursementController
// Notes:
//   - Backend has no /loanaccount root GET or /loanaccount/customer/{id} listing endpoint.
//     Those are commented as TODO until the backend exposes them.
export const loanAccountApi = {
  // TODO[backend]: no GET /loanaccount (list all). Frontend has to filter via getById per loan id.
  getAll: () =>
    Promise.reject(new Error('GET /loanaccount (list all) not implemented on backend yet.')),

  getById: (id) => axiosClient.get(`/loanaccount/${id}`),

  // TODO[backend]: no GET /loanaccount/customer/{customerId}. Would need a new endpoint.
  getByCustomer: () =>
    Promise.reject(
      new Error('GET /loanaccount/customer/{customerId} not implemented on backend yet.')
    ),

  // Backend: POST /loanaccount/create
  create: (data) => axiosClient.post('/loanaccount/create', data),

  // Backend: close is internal-only at POST /disbursement/internal/{loanAccountId}/close.
  // Exposing it through the gateway is risky; using the internal path here since gateway routes
  // /disbursement/** to the service.
  close: (id) => axiosClient.post(`/disbursement/internal/${id}/close`),

  // Disbursement — backend: POST /disbursement/disburse (loanAccountId in body)
  disburse: (loanAccountId, data) =>
    axiosClient.post('/disbursement/disburse', { loanAccountId, ...data }),

  // TODO[backend]: no GET /disbursement/{loanAccountId} listing endpoint.
  getDisbursements: () =>
    Promise.reject(
      new Error('GET disbursements list not implemented on backend yet.')
    ),
};
