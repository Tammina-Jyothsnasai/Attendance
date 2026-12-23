import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getAuthItem, setAuthSession, updateStoredUser, clearAuthSession } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = getAuthItem('cp_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(async () => {
    try {
      if (getAuthItem('cp_access_token')) {
        await api.post('/auth/logout');
      }
    } catch {
      // ignore network error on logout
    } finally {
      clearAuthSession();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setSessionExpired(true);
      setUser(null);
    };
    window.addEventListener('cp-session-expired', onExpired);

    const token = getAuthItem('cp_access_token');
    if (token) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.data);
          updateStoredUser(res.data);
        })
        .catch(() => {
          clearAuthSession();
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => window.removeEventListener('cp-session-expired', onExpired);
  }, []);

  const login = async (email, password, rememberMe = false, expectedRole = null) => {
    const payload = expectedRole ? { email, password, expectedRole } : { email, password };
    const res = await api.post('/auth/login', payload);
    setAuthSession(res.data, rememberMe);
    setSessionExpired(false);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async ({ fullName, email, mobileNumber, password, confirmPassword, role, adminCode }, rememberMe = false) => {
    const payload = adminCode
      ? { fullName, email, mobileNumber, password, confirmPassword, role, adminCode }
      : { fullName, email, mobileNumber, password, confirmPassword, role };
    const res = await api.post('/auth/register', payload);
    setAuthSession(res.data, rememberMe);
    setSessionExpired(false);
    setUser(res.data.user);
    return res.data.user;
  };

  const loginWithGoogle = async (idToken, role = 'LEARNER', rememberMe = true, expectedRole = null) => {
    const payload = expectedRole ? { idToken, role, expectedRole } : { idToken, role };
    const res = await api.post('/auth/google', payload);
    setAuthSession(res.data, rememberMe);
    setSessionExpired(false);
    setUser(res.data.user);
    return res.data.user;
  };

  const refreshUser = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data);
    updateStoredUser(res.data);
    return res.data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        setSessionExpired,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
