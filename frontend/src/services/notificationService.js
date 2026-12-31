import { api, unwrap } from './api';

export const notificationService = {
  list: async (params = {}) => unwrap(await api.get('/notifications', { params })),
  markRead: async (id) => unwrap(await api.patch(`/notifications/${id}/read`)),
  markAllRead: async () => unwrap(await api.patch('/notifications/read-all')),
};

