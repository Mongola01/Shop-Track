import client from './client';
import { config } from '../config';

export const productsApi = {
  getAll: (params?: { search?: string; category?: string; page?: number; limit?: number }) =>
    client.get('/products', { params }),
  getOne: (id: number) => client.get(`/products/${id}`),
  getLowStock: (threshold = config.lowStockThreshold) => client.get('/products/low-stock', { params: { threshold } }),
  create: (data: {
    name: string; description?: string; price: number;
    unitCost?: number; quantity: number; category?: string;
  }) => client.post('/products', data),
  update: (id: number, data: Partial<{
    name: string; description: string; price: number;
    unitCost: number; quantity: number; category: string; isActive: boolean;
  }>) => client.patch(`/products/${id}`, data),
  deactivate: (id: number) => client.patch(`/products/${id}/deactivate`),
  delete: (id: number) => client.delete(`/products/${id}`),
};
