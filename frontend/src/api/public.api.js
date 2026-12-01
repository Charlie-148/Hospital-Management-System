import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const publicApi = {
  getPublicStats: async () => {
    const response = await axios.get(`${API_URL}/api/auth/public-stats`, {
      timeout: 8000,
    });
    return response.data;
  },

  submitCareerApplication: async (payload) => {
    const response = await axios.post(`${API_URL}/api/auth/careers/apply`, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 15000,
    });
    return response.data;
  },
};

export default publicApi;
