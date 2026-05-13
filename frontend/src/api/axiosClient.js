import axios from 'axios';
import { toast } from 'react-toastify';
const axiosClient = axios.create({
  baseURL: 'http://localhost:8888',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Request interceptor - attach JWT token
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - unwrap ApiResponse envelope + handle errors globally
//
// Most backend services wrap responses as:
//   { success: boolean, message: string, data: <payload>, timestamp: string }
// So once axios gives us response.data (the body), we still need to pull `.data`
// out of the envelope to get the actual payload the UI cares about.
//
// We only unwrap when the body actually looks like the envelope — otherwise we
// return it unchanged, so older endpoints (like identity-service's flat
// AuthResponse) keep working.
axiosClient.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (
      body &&
      typeof body === 'object' &&
      'success' in body &&
      'data' in body &&
      'timestamp' in body
    ) {
      return body.data;
    }
    return body;
  },
  (error) => {
    const message =
      error.response?.data?.message || error.message || 'Something went wrong';

    // Some calls (e.g. "check if X exists") naturally 404 — caller passes
    // { silent: true } in the axios config to suppress the global error toast.
    if (error.config?.silent) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      // Don't redirect on login/register page errors
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        toast.error('Session expired. Please login again.');
        window.location.href = '/login';
      } else {
        toast.error(message);
      }
    } else if (error.response?.status === 403) {
      toast.error('Access denied');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    } else {
      toast.error(message);
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
