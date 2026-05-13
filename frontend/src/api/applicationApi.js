import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: loan-app-mngmt-service. Gateway uses discovery locator → prefix all
// URLs with SERVICE.LOAN_APP (= /loancore360-m22, the lowercased eureka id).
const BASE = `${SERVICE.LOAN_APP}/api/v1/applications`;

export const applicationApi = {
  getAll: (params) => axiosClient.get(BASE, { params }),

  // Backend exposes filtering by status as a path variable (not a query param)
  // and expects the UPPERCASE enum name: DRAFT / SUBMITTED / UNDER_REVIEW / APPROVED / REJECTED.
  getByStatus: (status) =>
    axiosClient.get(`${BASE}/status/${String(status).toUpperCase()}`),

  getById: (id) => axiosClient.get(`${BASE}/${id}`),
  getByCustomer: (customerId) =>
    axiosClient.get(`${BASE}/customer/${customerId}`),
  create: (data) => axiosClient.post(BASE, data),
  update: (id, data) => axiosClient.put(`${BASE}/${id}`, data),

  // Backend: PATCH /api/v1/applications/{id}/submit (not POST)
  submit: (id) => axiosClient.patch(`${BASE}/${id}/submit`),

  uploadDocument: (id, formData) =>
    axiosClient.post(`${BASE}/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  // silent: true — an application with no documents shouldn't pop an error toast.
  getDocuments: (id) =>
    axiosClient.get(`${BASE}/${id}/documents`, { silent: true }),

  // Backend signature: PATCH /api/v1/applications/{applicationId}/documents/{documentId}/verify
  verifyDocument: (applicationId, documentId, status) =>
    axiosClient.patch(
      `${BASE}/${applicationId}/documents/${documentId}/verify`,
      { status }
    ),
};

// Alias for components that import { documentApi } directly.
export const documentApi = {
  listForApplication: (applicationId) => applicationApi.getDocuments(applicationId),
  upload: (applicationId, file, docType) => {
    const fd = new FormData();
    fd.append('file', file);
    if (docType) fd.append('docType', docType);
    return applicationApi.uploadDocument(applicationId, fd);
  },
  verify: (applicationId, documentId, payload) =>
    applicationApi.verifyDocument(applicationId, documentId, payload?.status || payload),
  delete: (applicationId, documentId) =>
    axiosClient.delete(`${BASE}/${applicationId}/documents/${documentId}`),
  downloadUrl: (applicationId, documentId) =>
    `${BASE}/${applicationId}/documents/${documentId}/download`,
};
