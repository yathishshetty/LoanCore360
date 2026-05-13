import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = `${SERVICE.NOTIFICATION}/api/notifications`;

export const notificationApi = {
  // POST /api/notifications?userId=...&message=...&category=...&status=...
  create: ({ userId, message, category, status }) =>
    axiosClient.post(BASE, null, { params: { userId, message, category, status } }),
  // GET /api/notifications/{userId}
  getByUser: (userId) => axiosClient.get(`${BASE}/${userId}`),
  // PUT /api/notifications/{notificationId}/read
  markRead: (notificationId) =>
    axiosClient.put(`${BASE}/${notificationId}/read`),
};
