import axiosClient from './axiosClient';

// Backend: appraisal-service (gateway: /appraisal/**, /approval/**)
// Controllers: AppraisalController, ApprovalController
// Notes:
//   - approve/reject/return are all collapsed into a single POST /approval/decide
//     on the backend; the action (APPROVED/REJECTED/RETURNED) goes in the body.
//   - There's no "approval history" or "pending applications" endpoint yet.
export const approvalApi = {
  // TODO[backend]: no /approvals/pending endpoint. Workaround: filter applications
  // by status from loan-app-mngmt-service: GET /api/v1/applications/status/SUBMITTED
  getPendingApplications: () =>
    axiosClient.get('/api/v1/applications/status/SUBMITTED'),

  getAppraisal: (applicationId) =>
    axiosClient.get(`/appraisal/${applicationId}`),

  // Backend: POST /appraisal/submit  (applicationId goes in the body)
  createAppraisal: (applicationId, data) =>
    axiosClient.post('/appraisal/submit', { applicationId, ...data }),

  // Backend: POST /approval/decide  (single endpoint for approve/reject/return)
  approve: (applicationId, data) =>
    axiosClient.post('/approval/decide', { applicationId, decision: 'APPROVED', ...data }),
  reject: (applicationId, data) =>
    axiosClient.post('/approval/decide', { applicationId, decision: 'REJECTED', ...data }),
  return: (applicationId, data) =>
    axiosClient.post('/approval/decide', { applicationId, decision: 'RETURNED', ...data }),

  // Backend: GET /approval/{applicationId}  (returns latest decision, not full history)
  getApprovalHistory: (applicationId) =>
    axiosClient.get(`/approval/${applicationId}`),
};
