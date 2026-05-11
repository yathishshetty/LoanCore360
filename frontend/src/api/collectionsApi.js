import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.COLLECTIONS}/api/collections`;

export const collectionsApi = {
  // POST /api/collections/sync-status/{loanId}
  syncStatus: (loanId) => axiosClient.post(`${BASE}/sync-status/${loanId}`),
  // POST /api/collections/actions
  recordAction: (data) => axiosClient.post(`${BASE}/actions`, data),
  // GET /api/collections/history/{loanId}
  getHistory: (loanId) => axiosClient.get(`${BASE}/history/${loanId}`),
};
