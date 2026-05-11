import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.LOAN_APP}/api/v1/customers`;

export const customerApi = {
  // POST /api/v1/customers
  create: (data) => axiosClient.post(BASE, data),
  // GET /api/v1/customers
  getAll: () => axiosClient.get(BASE),
  // GET /api/v1/customers/{id}
  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  // GET /api/v1/customers/contact/{contactInfo}
  getByContact: (contactInfo) =>
    axiosClient.get(`${BASE}/contact/${encodeURIComponent(contactInfo)}`),
  // GET /api/v1/customers/search?name=...
  searchByName: (name) =>
    axiosClient.get(`${BASE}/search`, { params: { name } }),
  // GET /api/v1/customers/segment/{segment}
  getBySegment: (segment) => axiosClient.get(`${BASE}/segment/${segment}`),
  // GET /api/v1/customers/kyc-status/{status}
  getByKyc: (status) => axiosClient.get(`${BASE}/kyc-status/${status}`),
  // GET /api/v1/customers/status/{status}
  getByStatus: (status) => axiosClient.get(`${BASE}/status/${status}`),
  // GET /api/v1/customers/count
  getCount: () => axiosClient.get(`${BASE}/count`),
  // GET /api/v1/customers/statistics
  getStatistics: () => axiosClient.get(`${BASE}/statistics`),
  // PUT /api/v1/customers/{id}
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),
  // PATCH /api/v1/customers/{id}/kyc
  updateKyc: (id, kycStatus) =>
    axiosClient.patch(`${BASE}/${id}/kyc`, { kycStatus }),
  // PATCH /api/v1/customers/{id}/status?status=...
  updateStatus: (id, status) =>
    axiosClient.patch(`${BASE}/${id}/status`, null, { params: { status } }),
  // DELETE /api/v1/customers/{id}
  delete: (id) => axiosClient.delete(`${BASE}/${id}`),
  // GET /api/v1/customers/{id}/applications
  getApplications: (id) => axiosClient.get(`${BASE}/${id}/applications`),
  // GET /api/v1/customers/{id}/eligibility
  getEligibility: (id) => axiosClient.get(`${BASE}/${id}/eligibility`),
};
