import axios from 'axios';
import { toast } from 'react-toastify';

const axiosClient = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:8888',
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

// Request interceptor - attach JWT token
axiosClient.interceptors.request.use(
  (config) => {
    const url = config.url || '';
    
    // ✅ Never send token for auth endpoints
    if (url.includes('/auth/login') || url.includes('/auth/register')) {
      return config;
    }

    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - unwrap ApiResponse and handle errors globally
axiosClient.interceptors.response.use(
  (response) => {
    const body = response.data;
    // Unwrap Spring ApiResponse {success, message, data, timestamp} → data
    if (
      body &&
      typeof body === 'object' &&
      'success' in body &&
      'data' in body
    ) {
      return body.data;
    }
    return body;
  },
  (error) => {
    const status = error.response?.status;
    const apiBody = error.response?.data;
    const message =
      apiBody?.message ||
      apiBody?.error ||
      error.message ||
      'Something went wrong';

    if (status === 401) {
      const url = error.config?.url || '';
      const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

      if (!isAuthEndpoint) {
        const token = localStorage.getItem('token');

        // Check if token is actually expired
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          const isExpired = payload.exp * 1000 < Date.now();

          if (isExpired || !token) {
            // Genuine session expiry — wipe and redirect
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('customerId');
            toast.error('Session expired. Please login again.');
            window.location.href = '/login';
          }
          // ✅ If token is valid, just silently reject — backend microservice issue
          // DON'T wipe session, DON'T redirect
        } catch {
          // malformed token — wipe
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('customerId');
          window.location.href = '/login';
        }
      } else {
        toast.error(message); // login page 401 — wrong credentials
      }
    } else if (status === 403) {
      toast.error('Access denied');
    } else if (status >= 500) {
      toast.error('Server error. Please try again later.');
    } else if (status === 404) {
      // 404s are often expected (e.g. customer not found yet); page-level code can handle.
      // Don't auto-toast.
    } else {
      toast.error(message);
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
