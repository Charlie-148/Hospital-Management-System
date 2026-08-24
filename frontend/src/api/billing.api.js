import api from './client';

export const billingApi = {
  getBills: async (params = {}) => {
    const response = await api.get('/api/bills', { params });
    return response.data;
  },

  getBillById: async (id) => {
    const response = await api.get(`/api/bills/${id}`);
    return response.data;
  },

  getPatientBills: async (patientId) => {
    const response = await api.get(`/api/bills/patient/${patientId}`);
    return response.data;
  },

  getAppointmentBills: async (appointmentId) => {
    const response = await api.get(`/api/bills/appointment/${appointmentId}`);
    return response.data;
  },

  createBill: async (billData) => {
    const response = await api.post('/api/bills', billData);
    return response.data;
  },

  updateBill: async (id, billData) => {
    const response = await api.patch(`/api/bills/${id}`, billData);
    return response.data;
  },

  updateBillStatus: async (id, paymentStatus) => {
    const response = await api.patch(`/api/bills/${id}/status`, { paymentStatus });
    return response.data;
  },

  deleteBill: async (id) => {
    const response = await api.delete(`/api/bills/${id}`);
    return response.data;
  },
};
