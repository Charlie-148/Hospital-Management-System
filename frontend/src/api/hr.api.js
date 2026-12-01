import api from './client';

export const hrApi = {
  // Admin: Career Applications
  getCareerApplications: async (params = {}) => {
    const response = await api.get('/api/auth/careers', { params });
    return response.data;
  },

  approveCareerApplication: async (id, payload = {}) => {
    const response = await api.patch(`/api/auth/careers/${id}/approve`, payload);
    return response.data;
  },

  rejectCareerApplication: async (id, payload = {}) => {
    const response = await api.patch(`/api/auth/careers/${id}/reject`, payload);
    return response.data;
  },

  // Staff: Leave Requests
  applyLeave: async (payload) => {
    const response = await api.post('/api/auth/leaves', payload);
    return response.data;
  },

  getMyLeaves: async () => {
    const response = await api.get('/api/auth/leaves/my');
    return response.data;
  },

  cancelLeave: async (id) => {
    const response = await api.patch(`/api/auth/leaves/${id}/cancel`);
    return response.data;
  },

  // Admin: All Staff Leaves
  getAllLeaves: async (params = {}) => {
    const response = await api.get('/api/auth/leaves', { params });
    return response.data;
  },

  reviewLeave: async (id, payload) => {
    const response = await api.patch(`/api/auth/leaves/${id}/review`, payload);
    return response.data;
  },
};

export default hrApi;
