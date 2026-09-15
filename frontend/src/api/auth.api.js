import api from './client';

export const authApi = {
  // Pre-Password Verification Endpoints
  sendEmailOtp: async (data) => {
    const response = await api.post('/api/auth/send-email-otp', data);
    return response.data;
  },

  verifyEmailOtp: async (data) => {
    const response = await api.post('/api/auth/verify-email-otp', data);
    return response.data;
  },

  sendMobileOtp: async (data) => {
    const response = await api.post('/api/auth/send-mobile-otp', data);
    return response.data;
  },

  verifyMobileOtp: async (data) => {
    const response = await api.post('/api/auth/verify-mobile-otp', data);
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/api/auth/register', userData);
    return response.data;
  },

  // Aliases for email OTP verification & resend
  verifyOtp: async (data) => {
    const response = await api.post('/api/auth/verify-email-otp', data);
    return response.data;
  },

  resendOtp: async (data) => {
    const response = await api.post('/api/auth/send-email-otp', data);
    return response.data;
  },

  // Standard Authentication
  login: async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);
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

  resetPassword: async (data) => {
    const response = await api.post('/api/auth/reset-password', data);
    return response.data;
  },
};

export default authApi;
