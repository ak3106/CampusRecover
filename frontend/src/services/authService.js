import { api, unwrap } from './api';

export const authService = {
  loginStudent: async (payload) => unwrap(await api.post('/auth/login/student', payload)),
  loginStaff: async (payload) => unwrap(await api.post('/auth/login/staff', payload)),
  registerStudent: async (payload) => unwrap(await api.post('/auth/register/student', payload)),
  register: async (payload) => unwrap(await api.post('/auth/register/student', payload)),
  me: async () => unwrap(await api.get('/auth/me')),
  logout: async () => unwrap(await api.post('/auth/logout')),
};

