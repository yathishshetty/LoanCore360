import axiosClient from './axiosClient';

// Backend: loan-app-mngmt-service (gateway: /api/v1/applications/**, /api/v1/documents/**)
// Controller: LoanApplicationController, LoanDocumentController
export const applicationApi = {
  getAll: (params) => axiosClient.get('/api/v1/applications', { params }),

  // Backend exposes filtering by status as a path variable (not a query param)
  // and expects the UPPERCASE enum name: DRAFT / SUBMITTED / UNDER_REVIEW / APPROVED / REJECTED.
  getByStatus: (status) =>
    axiosClient.get(`/api/v1/applications/status/${String(status).toUpperCase()}`),

  getById: (id) => axiosClient.get(`/api/v1/applications/${id}`),
  getByCustomer: (customerId) =>
    axiosClient.get(`/api/v1/applications/customer/${customerId}`),
  create: (data) => axiosClient.post('/api/v1/applications', data),
  update: (id, data) => axiosClient.put(`/api/v1/applications/${id}`, data),

  // Backend: PATCH /api/v1/applications/{id}/submit (not POST)
  submit: (id) => axiosClient.patch(`/api/v1/applications/${id}/submit`),

  uploadDocument: (id, formData) =>
    axiosClient.post(`/api/v1/applications/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  // silent: true — an application with no documents shouldn't pop an error toast.
  getDocuments: (id) =>
    axiosClient.get(`/api/v1/applications/${id}/documents`, { silent: true }),

  // Backend signature: PATCH /api/v1/applications/{applicationId}/documents/{documentId}/verify
  // The old mock used a flat /documents/{docId}/verify; we now need both ids.
  verifyDocument: (applicationId, documentId, status) =>
    axiosClient.patch(
      `/api/v1/applications/${applicationId}/documents/${documentId}/verify`,
      { status }
    ),
};
