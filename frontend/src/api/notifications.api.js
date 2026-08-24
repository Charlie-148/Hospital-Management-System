import api from './client';

export const notificationsApi = {
  getNotifications: async (params = {}) => {
    const response = await api.get('/api/notifications', { params });
    return response.data;
  },

  getUnreadNotifications: async () => {
    const response = await api.get('/api/notifications/unread');
    return response.data;
  },

  getNotificationById: async (id) => {
    const response = await api.get(`/api/notifications/${id}`);
    return response.data;
  },

  createNotification: async (notificationData) => {
    const response = await api.post('/api/notifications', notificationData);
    return response.data;
  },

  markAsRead: async (id) => {
    const response = await api.patch(`/api/notifications/${id}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.patch('/api/notifications/read-all');
    return response.data;
  },

  deleteNotification: async (id) => {
    const response = await api.delete(`/api/notifications/${id}`);
    return response.data;
  },

  deleteAllNotifications: async () => {
    const response = await api.delete('/api/notifications');
    return response.data;
  },
};
