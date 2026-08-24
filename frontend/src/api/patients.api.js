import api from './client';

export const patientsApi = {
  getPatients: async (params = {}) => {
    const response = await api.get('/api/patients', { params });
    return response.data;
  },

  getPatientById: async (id) => {
    const response = await api.get(`/api/patients/${id}`);
    return response.data;
  },

  getPatientByUserId: async (userId) => {
    const response = await api.get(`/api/patients/user/${userId}`);
    return response.data;
  },

  createPatient: async (patientData) => {
    const response = await api.post('/api/patients', patientData);
    return response.data;
  },

  updatePatient: async (id, patientData) => {
    const response = await api.patch(`/api/patients/${id}`, patientData);
    return response.data;
  },

  deletePatient: async (id) => {
    const response = await api.delete(`/api/patients/${id}`);
    return response.data;
  },
};
