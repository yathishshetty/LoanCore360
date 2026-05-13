import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/authApi';
import { toast } from 'react-toastify';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('user');
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem('user');
      }
    }
    setLoading(false);
  }, []);

  // Decode the JWT payload (no signature check — server already did that).
  // We only need this so the UI can show userId / role without an extra round-trip.
  const decodeJwt = (token) => {
    try {
      const payload = token.split('.')[1];
      const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(json);
    } catch {
      return {};
    }
  };

  const login = async (credentials) => {
    try {
      // Backend (identity-service AuthResponse) returns a FLAT shape:
      //   { token, username, role }
      // We reshape it into the { token, user: {...} } form the UI expects,
      // and pull userId out of the JWT claims (since the response body
      // doesn't include it).
      const data = await authApi.login(credentials);
      const claims = decodeJwt(data.token);
      const userObj = {
        userId: claims.userId,
        id: claims.userId,           // alias — some components read .id
        username: data.username,
        name: data.username,         // backend has no separate display name yet
        role: data.role,
      };
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(userObj));
      setUser(userObj);
      toast.success(`Welcome back, ${userObj.username}!`);
      return userObj;
    } catch (err) {
      throw err;
    }
  };

  const logout = async () => {
    // Hit the backend first so identity-service can write the LOGOUT audit
    // row while the bearer token is still attached. We don't await success —
    // even if the network call fails (or the token already expired), we
    // still want to clear the local session.
    try {
      await authApi.logout();
    } catch {
      // ignore — audit is best-effort
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    toast.info('Logged out successfully');
  };

  const isAuthenticated = !!user;
  const hasRole = (roles) => {
    if (!user) return false;
    if (Array.isArray(roles)) return roles.includes(user.role);
    return user.role === roles;
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, isAuthenticated, hasRole }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
