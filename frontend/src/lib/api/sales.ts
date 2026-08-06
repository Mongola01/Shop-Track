import client from './client';

export const salesApi = {
  getAll: () => client.get('/sales'),
  getSummary: () => client.get('/sales/summary'),
  getSummaryByProduct: () => client.get('/sales/summary/by-product'),
  getReceipt: (id: number) => client.get(`/sales/${id}/receipt`),
  record: (productId: number, quantity: number) =>
    client.post('/sales', { productId, quantity }),
  return: (id: number, reason?: string) =>
    client.post(`/sales/${id}/return`, { reason }),
  delete: (id: number) => client.delete(`/sales/${id}`),
};
