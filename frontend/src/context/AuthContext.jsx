import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/authApi';
import { customerApi } from '../api/customerApi';
import { extractUserFromToken } from '../utils/jwt';
import { ROLES } from '../utils/constants';
import { toast } from 'react-toastify';

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
  CUSTOMER_ID: 'customerId',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [customerId, setCustomerIdState] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.USER);
    const storedCid = localStorage.getItem(STORAGE_KEYS.CUSTOMER_ID);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    }
    if (storedCid) {
      const n = Number(storedCid);
      if (!Number.isNaN(n)) setCustomerIdState(n);
    }
    setLoading(false);
  }, []);

  const setCustomerId = useCallback((id) => {
    if (id == null) {
      localStorage.removeItem(STORAGE_KEYS.CUSTOMER_ID);
      setCustomerIdState(null);
    } else {
      localStorage.setItem(STORAGE_KEYS.CUSTOMER_ID, String(id));
      setCustomerIdState(Number(id));
    }
  }, []);

  // After login as a CUSTOMER, try to discover their customer record by username/contact.
  const tryResolveCustomerId = async (username) => {
    if (!username) return null;
    try {
      const c = await customerApi.getByContact(username);
      if (c?.customerId) {
        setCustomerId(c.customerId);
        return c.customerId;
      }
    } catch {
      // not found yet — customer flow will prompt to set up profile
    }
    return null;
  };

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    // backend response: { token, username, role }
    const claims = extractUserFromToken(data.token);
    const merged = {
      username: data.username || claims?.username,
      role: data.role || claims?.role,
      userId: claims?.userId ?? null,
    };
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(merged));
    setUser(merged);

    if (merged.role === ROLES.CUSTOMER) {
      // Best-effort: attempt to resolve customerId from username
      await tryResolveCustomerId(merged.username);
    } else {
      setCustomerId(null);
    }

    toast.success(`Welcome back, ${merged.username || 'user'}!`);
    return merged;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.CUSTOMER_ID);
    setUser(null);
    setCustomerIdState(null);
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
      value={{
        user,
        customerId,
        setCustomerId,
        loading,
        login,
        logout,
        isAuthenticated,
        hasRole,
        tryResolveCustomerId,
      }}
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
