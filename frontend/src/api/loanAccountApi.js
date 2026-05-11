import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = SERVICE.LOAN_ACCOUNT;

export const loanAccountApi = {
  // POST /loanaccount/create
  create: (data) => axiosClient.post(`${BASE}/loanaccount/create`, data),
  // GET /loanaccount/{id}
  getById: (id) => axiosClient.get(`${BASE}/loanaccount/${id}`),
  // POST /loanaccount/{id}/status  body: {status}
  updateStatus: (id, status) =>
    axiosClient.post(`${BASE}/loanaccount/${id}/status`, { status }),
};

export const disbursementApi = {
  // POST /disbursement/disburse
  disburse: (data) => axiosClient.post(`${BASE}/disbursement/disburse`, data),
};
