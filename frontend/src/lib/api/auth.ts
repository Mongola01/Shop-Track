import client from './client';

export const authApi = {
  status: () => client.get('/auth/status'),
  login: (username: string, password: string) =>
    client.post('/auth/login', { username, password }),
  setup: (data: { name: string; username: string; email: string; password: string }) =>
    client.post('/auth/setup', data),
  forgotPassword: (email: string) =>
    client.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    client.post('/auth/reset-password', { token, newPassword }),
};
