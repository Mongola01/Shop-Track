import client from './client';

export const restocksApi = {
  getAll: () => client.get('/restocks'),
  create: (data: { productId: number; quantity: number; unitCost?: number }) =>
    client.post('/restocks', data),
};
