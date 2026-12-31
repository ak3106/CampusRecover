import { api, unwrap } from './api';

export const handoverService = {
  get: async (id) => unwrap(await api.get(`/handovers/${id}`)),
  create: async (payload) => unwrap(await api.post('/handovers', payload)),
  complete: async (id) => unwrap(await api.patch(`/handovers/${id}/complete`)),
};

