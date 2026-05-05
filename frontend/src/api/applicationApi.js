import axiosClient from './axiosClient';

export const applicationApi = {
  getAll: (params) => axiosClient.get('/applications', { params }),
  getById: (id) => axiosClient.get(`/applications/${id}`),
  getByCustomer: (customerId) => axiosClient.get(`/applications/customer/${customerId}`),
  create: (data) => axiosClient.post('/applications', data),
  update: (id, data) => axiosClient.put(`/applications/${id}`, data),
  submit: (id) => axiosClient.post(`/applications/${id}/submit`),
  uploadDocument: (id, formData) =>
    axiosClient.post(`/applications/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getDocuments: (id) => axiosClient.get(`/applications/${id}/documents`),
  verifyDocument: (docId, status) =>
    axiosClient.patch(`/documents/${docId}/verify`, { status }),
};
