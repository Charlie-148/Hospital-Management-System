import api from './client';

export const aiApi = {
  getHealth: async () => {
    const response = await api.get('/api/ai/health');
    return response.data;
  },

  summarizeRecord: async (recordData) => {
    const response = await api.post('/api/ai/summarize-record', recordData);
    return response.data;
  },

  analyzeSymptoms: async (symptomsData) => {
    const response = await api.post('/api/ai/analyze-symptoms', symptomsData);
    return response.data;
  },

  prescriptionSummary: async (prescriptionData) => {
    const response = await api.post('/api/ai/prescription-summary', prescriptionData);
    return response.data;
  },

  sendChatMessage: async (message, conversation = []) => {
    const response = await api.post('/api/ai/chat', {
      message,
      conversation,
    });
    return response.data;
  },
};

export default aiApi;
