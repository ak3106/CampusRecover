import { api, unwrap } from './api';

export const locationService = {
  list: async (params = {}) => unwrap(await api.get('/locations', { params })),
  create: async (payload) => unwrap(await api.post('/locations', payload)),
  update: async (id, payload) => unwrap(await api.patch(`/locations/${id}`, payload)),
  deactivate: async (id) => unwrap(await api.delete(`/locations/${id}`)),
};

