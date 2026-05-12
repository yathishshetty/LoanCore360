import axiosClient from './axiosClient';

// ────────────────────────────────────────────────────────────────────
// Reports / analytics — backend: loancore360-analytics + gl-ledger-service
// Gateway routes: /api/v1/reports/**, /api/v1/analytics/**, /api/v1/ledger/**
// ────────────────────────────────────────────────────────────────────
export const reportsApi = {
  // Backend AnalyticsController: GET /api/v1/analytics/portfolio
  getDashboardStats: () => axiosClient.get('/api/v1/analytics/portfolio'),

  // Backend AnalyticsController: GET /api/v1/analytics/disbursement
  getDisbursementReport: (params) =>
    axiosClient.get('/api/v1/analytics/disbursement', { params }),

  // Backend AnalyticsController: GET /api/v1/analytics/overdue
  getDelinquencyReport: (params) =>
    axiosClient.get('/api/v1/analytics/overdue', { params }),

  // Backend AnalyticsController: GET /api/v1/analytics/npa
  getNpaReport: (params) =>
    axiosClient.get('/api/v1/analytics/npa', { params }),

  // Backend AnalyticsController: GET /api/v1/analytics/portfolio
  getPortfolioReport: (params) =>
    axiosClient.get('/api/v1/analytics/portfolio', { params }),

  // Backend gl-ledger: GET /api/v1/ledger/source?source=...  (no flat /ledger/entries)
  getLedgerEntries: (params) =>
    axiosClient.get('/api/v1/ledger/source', { params }),
};

// ────────────────────────────────────────────────────────────────────
// Notifications — backend: notification-service (gateway: /notifications/**)
// Available endpoints:
//   POST  /notifications/internal      (system-internal — not for UI)
//   GET   /notifications/user/{userId}
//   PUT   /notifications/{notificationId}/read
// ────────────────────────────────────────────────────────────────────
export const notificationApi = {
  // Backend has GET /notifications/user/{userId}. The current user's id must come from JWT.
  // The frontend should pass the user id explicitly until backend adds a /notifications/me endpoint.
  getAll: (userId) => axiosClient.get(`/notifications/user/${userId}`),

  // Backend: PUT (not PATCH) /notifications/{notificationId}/read
  markAsRead: (id) => axiosClient.put(`/notifications/${id}/read`),

  // TODO[backend]: no /notifications/read-all endpoint. Client-side workaround would be
  // to fetch unread list and mark each; expensive but unavoidable until backend adds it.
  markAllAsRead: () =>
    Promise.reject(new Error('Mark-all-as-read not implemented on backend yet.')),

  // TODO[backend]: no /notifications/unread-count. Compute client-side from getAll for now.
  getUnreadCount: () => Promise.resolve({ data: { count: 0 } }),
};

// ────────────────────────────────────────────────────────────────────
// Users + audit — backend: identity-service (gateway: /users/**, /audit/**)
// Available endpoints:
//   GET  /users/{role}/dashboard   (role-specific dashboards, NOT CRUD)
//   POST /audit/log
//   GET  /audit/user/{userId}
//   GET  /audit/action/{action}
// ────────────────────────────────────────────────────────────────────
export const userApi = {
  // TODO[backend]: identity-service has no /users CRUD endpoints — only role dashboards.
  getAll: () =>
    Promise.reject(new Error('GET /users (list) not implemented on backend yet.')),
  getById: () =>
    Promise.reject(new Error('GET /users/{id} not implemented on backend yet.')),
  create: () =>
    Promise.reject(new Error('Create user — use POST /auth/register on identity-service.')),
  update: () =>
    Promise.reject(new Error('PUT /users/{id} not implemented on backend yet.')),
  delete: () =>
    Promise.reject(new Error('DELETE /users/{id} not implemented on backend yet.')),

  // Audit logs — backend supports lookup by user or by action, but not a flat list.
  // Callers should pass { userId } or { action } in params; otherwise we error.
  getAuditLogs: (params = {}) => {
    if (params.userId) return axiosClient.get(`/audit/user/${params.userId}`);
    if (params.action) return axiosClient.get(`/audit/action/${params.action}`);
    return Promise.reject(
      new Error('GET /audit-logs (list all) not implemented on backend yet — pass {userId} or {action}.')
    );
  },
};
