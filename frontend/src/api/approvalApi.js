import axiosClient from './axiosClient';

export const approvalApi = {
  getPendingApplications: () => axiosClient.get('/approvals/pending'),
  getAppraisal: (applicationId) => axiosClient.get(`/applications/${applicationId}/appraisal`),
  createAppraisal: (applicationId, data) =>
    axiosClient.post(`/applications/${applicationId}/appraisal`, data),
  approve: (applicationId, data) =>
    axiosClient.post(`/applications/${applicationId}/approve`, data),
  reject: (applicationId, data) =>
    axiosClient.post(`/applications/${applicationId}/reject`, data),
  return: (applicationId, data) =>
    axiosClient.post(`/applications/${applicationId}/return`, data),
  getApprovalHistory: (applicationId) =>
    axiosClient.get(`/applications/${applicationId}/approval-history`),
};
