import client from './client';

export const usersApi = {
  getAll: (params?: { search?: string; role?: string }) =>
    client.get('/users', { params }),
  getOne: (id: number) => client.get(`/users/${id}`),
  create: (data: {
    name: string; username: string; email: string;
    password: string; role: 'Owner' | 'Manager' | 'Cashier' | 'Auditor';
  }) => client.post('/users', data),
  update: (id: number, data: Partial<{
    name: string; username: string; email: string; password: string;
  }>) => client.patch(`/users/${id}`, data),
  delete: (id: number) => client.delete(`/users/${id}`),
};
