import { api, unwrap } from './api';

export const adminService = {
  dashboard: async () => unwrap(await api.get('/admin/dashboard')),
  analytics: async () => unwrap(await api.get('/admin/analytics/recovery')),
  items: async (params = {}) => unwrap(await api.get('/admin/items', { params })),
  claims: async () => unwrap(await api.get('/admin/claims')),
  users: async () => unwrap(await api.get('/admin/users')),
  custody: async () => unwrap(await api.get('/admin/custody')),
  unclaimed: async () => unwrap(await api.get('/admin/unclaimed')),
  auditLogs: async () => unwrap(await api.get('/admin/audit-logs')),
  moderateItem: async (id, payload) => unwrap(await api.patch(`/admin/items/${id}/moderate`, payload)),
  reviewClaim: async (id, payload) => unwrap(await api.patch(`/admin/claims/${id}/review`, payload)),
  setUserStatus: async (id, payload) => unwrap(await api.patch(`/admin/users/${id}/status`, payload)),
};

