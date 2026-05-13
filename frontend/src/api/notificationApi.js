import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.NOTIFICATION}/api/notifications`;

export const notificationApi = {
  // POST /api/notifications?userId=...&message=...&category=...&status=...
  create: ({ userId, message, category, status }) =>
    axiosClient.post(BASE, null, { params: { userId, message, category, status } }),
  // GET /api/notifications/{userId} — silent: a new user with no notifications
  // returns 404, which is expected and shouldn't pop a toast.
  getByUser: (userId) => axiosClient.get(`${BASE}/${userId}`, { silent: true }),
  // PUT /api/notifications/{notificationId}/read
  markRead: (notificationId) =>
    axiosClient.put(`${BASE}/${notificationId}/read`),
};
