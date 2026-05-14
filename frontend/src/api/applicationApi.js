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

  // Backend signature:
  //   POST /api/v1/applications/{id}/documents?documentType=<DocumentType>
  //   multipart body must contain a "file" part.
  // documentType is a QUERY param, not part of the multipart body.
  //
  // IMPORTANT: explicitly unset Content-Type. axiosClient sets a default of
  // 'application/json' on the instance, which leaks into multipart calls and
  // makes Tomcat reject the request with "Current request is not a multipart
  // request". By setting it to undefined here, axios + the browser will set
  // 'multipart/form-data; boundary=...' with the correct boundary token.
  uploadDocument: (id, formData, documentType) =>
    axiosClient.post(`${BASE}/${id}/documents`, formData, {
      headers: { 'Content-Type': undefined },
      params: { documentType },
    }),
  // silent: true — an application with no documents shouldn't pop an error toast.
  getDocuments: (id) =>
    axiosClient.get(`${BASE}/${id}/documents`, { silent: true }),

  // Backend expects DocumentVerificationRequest:
  //   { verificationStatus: 'VERIFIED'|'REJECTED', verificationRemarks?: string }
  verifyDocument: (applicationId, documentId, body) =>
    axiosClient.patch(
      `${BASE}/${applicationId}/documents/${documentId}/verify`,
      body
    ),
};

// Alias for components that import { documentApi } directly.
export const documentApi = {
  listForApplication: (applicationId) => applicationApi.getDocuments(applicationId),
  upload: (applicationId, file, documentType) => {
    const fd = new FormData();
    fd.append('file', file);
    return applicationApi.uploadDocument(applicationId, fd, documentType);
  },
  // payload should be { verificationStatus, verificationRemarks? }
  verify: (applicationId, documentId, payload) =>
    applicationApi.verifyDocument(applicationId, documentId, payload),
  delete: (applicationId, documentId) =>
    axiosClient.delete(`${BASE}/${applicationId}/documents/${documentId}`),
  // Streams the file as a Blob with the JWT attached, then triggers a browser
  // download. Using a plain <a href> wouldn't send the Authorization header.
  download: async (applicationId, documentId, suggestedName) => {
    const resp = await axiosClient.get(
      `${BASE}/${applicationId}/documents/${documentId}/download`,
      { responseType: 'blob' }
    );
    const blob = resp instanceof Blob ? resp : new Blob([resp]);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = suggestedName || `document-${documentId}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
