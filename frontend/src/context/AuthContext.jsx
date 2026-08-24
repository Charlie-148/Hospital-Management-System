import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth.api';
import { getToken, setToken, getUser, setUser, clearAuth } from '../utils/token';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setAuthToken] = useState(() => getToken());
  const [user, setAuthUser] = useState(() => getUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = getToken();
      const storedUser = getUser();

      if (storedToken && storedUser) {
        setAuthToken(storedToken);
        setAuthUser(storedUser);
      } else {
        clearAuth();
        setAuthToken(null);
        setAuthUser(null);
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email, password) => {
    const response = await authApi.login({ email, password });
    // Backend returns data: { user: {...}, accessToken: "..." }
    const resData = response.data || response;
    const accessToken = resData.accessToken;
    const userData = resData.user;

    if (!accessToken || !userData) {
      throw new Error('Invalid authentication response from server');
    }

    setToken(accessToken);
    setUser(userData);
    setAuthToken(accessToken);
    setAuthUser(userData);

    return userData;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore logout API failures
    } finally {
      clearAuth();
      setAuthToken(null);
      setAuthUser(null);
    }
  };

  const isAuthenticated = Boolean(token && user);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
