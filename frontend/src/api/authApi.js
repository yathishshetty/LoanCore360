import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

const BASE = SERVICE.IDENTITY;

export const authApi = {
  // POST /identity-service/auth/login → { token, username, role }
  login: (credentials) => axiosClient.post(`${BASE}/auth/login`, credentials),

  // POST /identity-service/auth/register → { userId, username, email, role }
  register: (data) => axiosClient.post(`${BASE}/auth/register`, data),
};
