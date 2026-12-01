import axios from 'axios';
import { getToken, clearAuth } from '../utils/token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Central Error Handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';

    let userFriendlyMessage = 'Something went wrong. Please try again.';

    if (status === 401) {
      userFriendlyMessage = 'Authentication required. Please log in again.';
      // Clear token and redirect to login if not already logging in
      if (!url.includes('/api/auth/login')) {
        clearAuth();
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    } else if (status === 403) {
      userFriendlyMessage = error.response?.data?.message || 'Access denied. You do not have permission for this action.';
    } else if (status === 404) {
      userFriendlyMessage = error.response?.data?.message || 'Requested resource not found.';
    } else if (status === 429) {
      userFriendlyMessage = 'Too many requests. Please wait a moment.';
    } else if (status === 503) {
      userFriendlyMessage = 'AI Assistant is temporarily unavailable. Please try again later.';
    } else if (status >= 500) {
      userFriendlyMessage = 'Something went wrong. Please try again.';
    } else if (error.code === 'ECONNABORTED' || error.message?.includes('Network Error')) {
      userFriendlyMessage = 'AI Assistant is temporarily unavailable. Please try again later.';
    } else if (error.response?.data?.message) {
      userFriendlyMessage = error.response.data.message;
    }

    // Attach human readable message to error object
    error.userMessage = userFriendlyMessage;
    return Promise.reject(error);
  }
);

export default api;
