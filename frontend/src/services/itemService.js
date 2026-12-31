import { api, unwrap } from './api';

export const itemService = {
  list: async (params = {}) => unwrap(await api.get('/items', { params })),
  get: async (id) => unwrap(await api.get(`/items/${id}`)),
  matches: async (id) => unwrap(await api.get(`/items/${id}/matches`)),
  create: async (type, payload) => unwrap(await api.post(`/items/${type.toLowerCase()}`, payload)),
  close: async (id) => unwrap(await api.patch(`/items/${id}/close`)),
};

