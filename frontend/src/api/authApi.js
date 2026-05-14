import axiosClient from './axiosClient';
import { SERVICE } from '../utils/constants';

// Backend: identity-service. Gateway uses discovery locator → URLs are
// prefixed with the lowercased service id (SERVICE.IDENTITY = /identity-service).
// Supported on backend: /auth/login, /auth/register
// NOT implemented on backend: /auth/logout, /auth/me, /auth/change-password
//   → these are stubbed client-side; remove the JWT from localStorage on logout.
//
// Note on role assignment:
//   The backend currently accepts any role on /auth/register, so the UI restricts
//   self-registration to CUSTOMER as a UX convention only. Staff users (BRANCH_OFFICER,
//   APPROVER, OPERATIONS, COLLECTIONS, ADMIN) are seeded directly in MySQL — see the
//   identity_db.users INSERT we ran. There is intentionally no adminRegister() here
//   because the corresponding backend endpoint does not exist.
export const authApi = {
  login: (credentials) => axiosClient.post(`${SERVICE.IDENTITY}/auth/login`, credentials),

  // Public self-registration. UI sends role=CUSTOMER; backend trusts it.
  register: (data) => axiosClient.post(`${SERVICE.IDENTITY}/auth/register`, data),

  // POST /auth/logout — backend reads the bearer token, extracts userId+role,
  // and writes a LOGOUT row to identity_db.audit_log. Marked silent so a
  // failed network call doesn't pop a toast right as we're navigating to /login.
  logout: () =>
    axiosClient.post(`${SERVICE.IDENTITY}/auth/logout`, null, { silent: true }),

  // TODO[backend]: no /auth/me endpoint. Decode the JWT client-side instead, or add it server-side.
  getProfile: () => Promise.resolve({ data: null }),

  // TODO[backend]: no /auth/change-password endpoint.
  changePassword: () =>
    Promise.reject(new Error('Change password is not implemented on the backend yet.')),
};
