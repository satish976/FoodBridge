import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/endpoints';
import { getAuthToken, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    try {
      const res = await authApi.me();
      setUser(res.data?.data?.user || null);
    } catch {
      setUser(null);
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Only check /me if we have a session token or cookie-based session
    if (getAuthToken()) {
      loadCurrentUser();
    } else {
      authApi
        .me()
        .then((res) => setUser(res.data?.data?.user || null))
        .catch(() => setUser(null))
        .finally(() => setLoading(false));
    }
  }, [loadCurrentUser]);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { user: loggedUser, token } = res.data.data;
    setAuthToken(token);
    setUser(loggedUser);
    return loggedUser;
  };

  const adminLogin = async (credentials) => {
    const res = await authApi.adminLogin(credentials);
    const { user: loggedUser, token } = res.data.data;
    setAuthToken(token);
    setUser(loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const { user: newUser, token } = res.data.data;
    setAuthToken(token);
    setUser(newUser);
    return newUser;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        adminLogin,
        register,
        logout,
        updateUser,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
