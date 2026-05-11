import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.LOAN_APP}/api/v1/applications`;

export const applicationApi = {
  // POST /api/v1/applications
  create: (data) => axiosClient.post(BASE, data),
  // GET /api/v1/applications
  getAll: () => axiosClient.get(BASE),
  // GET /api/v1/applications/{id}
  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  // GET /api/v1/applications/customer/{customerId}
  getByCustomer: (customerId) => axiosClient.get(`${BASE}/customer/${customerId}`),
  // GET /api/v1/applications/status/{status}
  getByStatus: (status) => axiosClient.get(`${BASE}/status/${status}`),
  // GET /api/v1/applications/product/{productId}
  getByProduct: (productId) => axiosClient.get(`${BASE}/product/${productId}`),
  // GET /api/v1/applications/date-range?from=&to=
  getByDateRange: (from, to) =>
    axiosClient.get(`${BASE}/date-range`, { params: { from, to } }),
  // GET /api/v1/applications/amount-range?min=&max=
  getByAmountRange: (min, max) =>
    axiosClient.get(`${BASE}/amount-range`, { params: { min, max } }),
  // GET /api/v1/applications/statistics
  getStatistics: () => axiosClient.get(`${BASE}/statistics`),
  // GET /api/v1/applications/{id}/eligibility
  getEligibility: (id) => axiosClient.get(`${BASE}/${id}/eligibility`),
  // PUT /api/v1/applications/{id}
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),
  // PATCH /api/v1/applications/{id}/submit
  submit: (id) => axiosClient.patch(`${BASE}/${id}/submit`),
  // PATCH /api/v1/applications/{id}/status
  updateStatus: (id, payload) => axiosClient.patch(`${BASE}/${id}/status`, payload),
  // PATCH /api/v1/applications/{id}/remarks?remarks=...
  updateRemarks: (id, remarks) =>
    axiosClient.patch(`${BASE}/${id}/remarks`, null, { params: { remarks } }),
  // DELETE /api/v1/applications/{id}
  delete: (id) => axiosClient.delete(`${BASE}/${id}`),
};

export const documentApi = {
  // POST /api/v1/applications/{appId}/documents (multipart, ?documentType=...)
  upload: (applicationId, file, documentType) => {
    const fd = new FormData();
    fd.append('file', file);
    return axiosClient.post(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents`,
      fd,
      {
        params: { documentType },
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
  },
  // GET /api/v1/applications/{appId}/documents
  listForApplication: (applicationId) =>
    axiosClient.get(`${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents`),
  // GET /api/v1/applications/{appId}/documents/{docId}
  getOne: (applicationId, documentId) =>
    axiosClient.get(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/${documentId}`
    ),
  // GET /api/v1/applications/{appId}/documents/{docId}/download
  downloadUrl: (applicationId, documentId) =>
    `${process.env.REACT_APP_API_BASE_URL || 'http://localhost:8888'}${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/${documentId}/download`,
  // PATCH .../verify
  verify: (applicationId, documentId, payload) =>
    axiosClient.patch(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/${documentId}/verify`,
      payload
    ),
  // DELETE
  delete: (applicationId, documentId) =>
    axiosClient.delete(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/${documentId}`
    ),
  // GET .../type/{type}
  getByType: (applicationId, documentType) =>
    axiosClient.get(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/type/${documentType}`
    ),
  // GET .../pending-verification
  getPendingForApplication: (applicationId) =>
    axiosClient.get(
      `${SERVICE.LOAN_APP}/api/v1/applications/${applicationId}/documents/pending-verification`
    ),
  // GET /api/v1/documents (admin)
  listAll: () => axiosClient.get(`${SERVICE.LOAN_APP}/api/v1/documents`),
  // GET /api/v1/documents/pending (admin)
  listAllPending: () => axiosClient.get(`${SERVICE.LOAN_APP}/api/v1/documents/pending`),
};
