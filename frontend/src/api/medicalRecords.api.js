import api from './client';

export const medicalRecordsApi = {
  getMedicalRecords: async (params = {}) => {
    const response = await api.get('/api/medical-records', { params });
    return response.data;
  },

  getMedicalRecordById: async (id) => {
    const response = await api.get(`/api/medical-records/${id}`);
    return response.data;
  },

  getPatientMedicalRecords: async (patientId) => {
    const response = await api.get(`/api/medical-records/patient/${patientId}`);
    return response.data;
  },

  getDoctorMedicalRecords: async (doctorId) => {
    const response = await api.get(`/api/medical-records/doctor/${doctorId}`);
    return response.data;
  },

  createMedicalRecord: async (recordData) => {
    const response = await api.post('/api/medical-records', recordData);
    return response.data;
  },

  updateMedicalRecord: async (id, recordData) => {
    const response = await api.patch(`/api/medical-records/${id}`, recordData);
    return response.data;
  },

  deleteMedicalRecord: async (id) => {
    const response = await api.delete(`/api/medical-records/${id}`);
    return response.data;
  },
};
