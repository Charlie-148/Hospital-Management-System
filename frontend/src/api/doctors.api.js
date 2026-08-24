import api from './client';

export const doctorsApi = {
  getDoctors: async (params = {}) => {
    const response = await api.get('/api/doctors', { params });
    return response.data;
  },

  getDoctorById: async (id) => {
    const response = await api.get(`/api/doctors/${id}`);
    return response.data;
  },

  getDoctorByUserId: async (userId) => {
    const response = await api.get(`/api/doctors/user/${userId}`);
    return response.data;
  },

  createDoctor: async (doctorData) => {
    const response = await api.post('/api/doctors', doctorData);
    return response.data;
  },

  updateDoctor: async (id, doctorData) => {
    const response = await api.patch(`/api/doctors/${id}`, doctorData);
    return response.data;
  },

  deleteDoctor: async (id) => {
    const response = await api.delete(`/api/doctors/${id}`);
    return response.data;
  },
};
