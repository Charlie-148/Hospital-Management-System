import api from './client';

export const authApi = {
  login: async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/api/auth/register', userData);
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/api/auth/me');
    return response.data;
  },

  logout: async () => {
    try {
      const response = await api.post('/api/auth/logout');
      return response.data;
    } catch {
      return null;
    }
  },

  changePassword: async (passwords) => {
    const response = await api.post('/api/auth/change-password', passwords);
    return response.data;
  },

  forgotPassword: async (data) => {
    const response = await api.post('/api/auth/forgot-password', data);
    return response.data;
  },

  verifyOtp: async (data) => {
    const response = await api.post('/api/auth/verify-otp', data);
    return response.data;
  },

  resetPassword: async (data) => {
    const response = await api.post('/api/auth/reset-password', data);
    return response.data;
  },
};
