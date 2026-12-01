import api from './client';

export const prescriptionsApi = {
  getPrescriptions: async (params = {}) => {
    const response = await api.get('/api/prescriptions', { params });
    return response.data;
  },

  getPrescriptionById: async (id) => {
    const response = await api.get(`/api/prescriptions/${id}`);
    return response.data;
  },

  getPatientPrescriptions: async (patientId) => {
    const response = await api.get(`/api/prescriptions/patient/${patientId}`);
    return response.data;
  },

  getDoctorPrescriptions: async (doctorId) => {
    const response = await api.get(`/api/prescriptions/doctor/${doctorId}`);
    return response.data;
  },

  createPrescription: async (data) => {
    const response = await api.post('/api/prescriptions', data);
    return response.data;
  },

  updatePrescription: async (id, data) => {
    const response = await api.patch(`/api/prescriptions/${id}`, data);
    return response.data;
  },

  deletePrescription: async (id) => {
    const response = await api.delete(`/api/prescriptions/${id}`);
    return response.data;
  },
};

