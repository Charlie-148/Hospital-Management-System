import api from './client';

export const appointmentsApi = {
  getAppointments: async (params = {}) => {
    const response = await api.get('/api/appointments', { params });
    return response.data;
  },

  getAppointmentById: async (id) => {
    const response = await api.get(`/api/appointments/${id}`);
    return response.data;
  },

  createAppointment: async (appointmentData) => {
    const response = await api.post('/api/appointments', appointmentData);
    return response.data;
  },

  updateAppointment: async (id, appointmentData) => {
    const response = await api.put(`/api/appointments/${id}`, appointmentData);
    return response.data;
  },

  deleteAppointment: async (id) => {
    const response = await api.delete(`/api/appointments/${id}`);
    return response.data;
  },

  getDoctorAvailability: async (doctorId, date) => {
    const params = date ? { date } : {};
    const response = await api.get(`/api/appointments/availability/${doctorId}`, { params });
    return response.data;
  },
};
