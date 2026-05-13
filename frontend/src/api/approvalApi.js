import axiosClient from './axiosClient';

// Backend: appraisal-service (gateway: /appraisal/**, /approval/**)
// Controllers: AppraisalController, ApprovalController
// Notes:
//   - approve/reject/return are all collapsed into a single POST /approval/decide
//     on the backend; the action (APPROVED/REJECTED/RETURNED) goes in the body.
//   - There's no "approval history" or "pending applications" endpoint yet.
export const approvalApi = {
  // "Pending approvals" = applications that have been submitted by the branch officer
  // and are now in the approver's queue. Because submit-by-branch auto-triggers
  // the appraisal-service (which flips status DRAFT → SUBMITTED → UNDER_REVIEW almost
  // instantly), the status the approver actually sees is UNDER_REVIEW. We also include
  // SUBMITTED as a fallback in case the auto-trigger failed and an application is
  // stuck pre-appraisal.
  getPendingApplications: async () => {
    const [underReview, submitted] = await Promise.all([
      axiosClient.get('/api/v1/applications/status/UNDER_REVIEW').catch(() => []),
      axiosClient.get('/api/v1/applications/status/SUBMITTED').catch(() => []),
    ]);
    const arr = (x) => (Array.isArray(x) ? x : x?.content || []);
    return [...arr(underReview), ...arr(submitted)];
  },

  // "silent: true" tells axiosClient to skip the global error toast — a 404 here
  // just means the approver hasn't saved an appraisal yet, which is the normal case.
  getAppraisal: (applicationId) =>
    axiosClient.get(`/appraisal/${applicationId}`, { silent: true }),

  // Backend: POST /appraisal/submit  — accepts CreditAppraisal entity directly.
  // Required fields: applicationId, analystId, score, appraisedDate. Optional: remarks.
  createAppraisal: (applicationId, analystId, data) =>
    axiosClient.post('/appraisal/submit', {
      applicationId,
      analystId,
      score: data.score,
      remarks: data.remarks,
      appraisedDate: new Date().toISOString().slice(0, 10), // yyyy-MM-dd
    }),

  // Backend: POST /approval/decide  — accepts ApprovalStage entity directly.
  // Required: applicationId, approverId, stageName, decision.
  // The Decision enum on the backend is TitleCase: Pending / Approved / Rejected / SentBack.
  approve: (applicationId, approverId, data) =>
    axiosClient.post('/approval/decide', {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'Approved',
      notes: data.notes,
    }),
  reject: (applicationId, approverId, data) =>
    axiosClient.post('/approval/decide', {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'Rejected',
      notes: data.notes,
    }),
  // "Return for more info" maps to backend's SentBack enum value.
  return: (applicationId, approverId, data) =>
    axiosClient.post('/approval/decide', {
      applicationId,
      approverId,
      stageName: 'CreditApproval',
      decision: 'SentBack',
      notes: data.notes,
    }),

  // Backend: GET /approval/{applicationId}  (returns latest decision, not full history)
  getApprovalHistory: (applicationId) =>
    axiosClient.get(`/approval/${applicationId}`),
};
