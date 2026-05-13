import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: appraisal-service (handles /appraisal/** + /approval/**).
// loan-app-mngmt-service owns /api/v1/applications/**.
// Both go through gateway via discovery locator.
const APPRAISAL = `${SERVICE.APPRAISAL}/appraisal`;
const APPROVAL = `${SERVICE.APPRAISAL}/approval`;
const APPS = `${SERVICE.LOAN_APP}/api/v1/applications`;

export const approvalApi = {
  // Submit-by-branch auto-triggers appraisal-service which flips status
  // DRAFT → SUBMITTED → UNDER_REVIEW. We include SUBMITTED as a fallback in case
  // the auto-trigger failed and an application is stuck pre-appraisal.
  getPendingApplications: async () => {
    const [underReview, submitted] = await Promise.all([
      axiosClient.get(`${APPS}/status/UNDER_REVIEW`).catch(() => []),
      axiosClient.get(`${APPS}/status/SUBMITTED`).catch(() => []),
    ]);
    const arr = (x) => (Array.isArray(x) ? x : x?.content || []);
    return [...arr(underReview), ...arr(submitted)];
  },

  // silent: 404 = approver hasn't saved an appraisal yet, normal case.
  getAppraisal: (applicationId) =>
    axiosClient.get(`${APPRAISAL}/${applicationId}`, { silent: true }),

  // Backend: POST /appraisal/submit — required: applicationId, analystId, score, appraisedDate.
  createAppraisal: (applicationId, analystId, data) =>
    axiosClient.post(`${APPRAISAL}/submit`, {
      applicationId,
      analystId,
      score: data.score,
      remarks: data.remarks,
      appraisedDate: new Date().toISOString().slice(0, 10),
    }),

  // Backend: POST /approval/decide — Decision enum: Pending / Approved / Rejected / SentBack.
  approve: (applicationId, approverId, data) =>
    axiosClient.post(`${APPROVAL}/decide`, {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'Approved',
      notes: data.notes,
    }),
  reject: (applicationId, approverId, data) =>
    axiosClient.post(`${APPROVAL}/decide`, {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'Rejected',
      notes: data.notes,
    }),
  return: (applicationId, approverId, data) =>
    axiosClient.post(`${APPROVAL}/decide`, {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'SentBack',
      notes: data.notes,
    }),

  getApprovalHistory: (applicationId) =>
    axiosClient.get(`${APPROVAL}/${applicationId}`),
};
