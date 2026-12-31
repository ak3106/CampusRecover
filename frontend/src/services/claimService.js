import { api, unwrap } from './api';

export const claimService = {
  listMine: async () => unwrap(await api.get('/claims/my')),
  get: async (id) => unwrap(await api.get(`/claims/${id}`)),
  create: async (payload) => unwrap(await api.post('/claims', payload)),
  review: async (id, payload) => unwrap(await api.patch(`/claims/${id}/review`, payload)),
  dispute: async (id, payload) => unwrap(await api.post(`/claims/${id}/dispute`, payload)),
};

