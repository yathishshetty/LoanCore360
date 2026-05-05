import axiosClient from './axiosClient';

export const reportsApi = {
  getDashboardStats: () => axiosClient.get('/reports/dashboard'),
  getDisbursementReport: (params) =>
    axiosClient.get('/reports/disbursements', { params }),
  getDelinquencyReport: (params) =>
    axiosClient.get('/reports/delinquency', { params }),
  getNpaReport: (params) => axiosClient.get('/reports/npa', { params }),
  getPortfolioReport: (params) => axiosClient.get('/reports/portfolio', { params }),
  getLedgerEntries: (params) => axiosClient.get('/ledger/entries', { params }),
};

export const notificationApi = {
  getAll: () => axiosClient.get('/notifications'),
  markAsRead: (id) => axiosClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => axiosClient.patch('/notifications/read-all'),
  getUnreadCount: () => axiosClient.get('/notifications/unread-count'),
};

export const userApi = {
  getAll: () => axiosClient.get('/users'),
  getById: (id) => axiosClient.get(`/users/${id}`),
  create: (data) => axiosClient.post('/users', data),
  update: (id, data) => axiosClient.put(`/users/${id}`, data),
  delete: (id) => axiosClient.delete(`/users/${id}`),
  getAuditLogs: (params) => axiosClient.get('/audit-logs', { params }),
};
