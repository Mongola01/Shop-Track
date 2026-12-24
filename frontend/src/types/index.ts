export type Role = 'Owner' | 'Manager' | 'Cashier' | 'Auditor';

export interface AuthUser {
  id: number;
  username: string;
  role: Role;
}

export interface User {
  id: number;
  name: string;
  username: string;
  email: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  price: string;
  unitCost: string;
  quantity: number;
  category?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  updatedById?: number;
}

export interface Sale {
  id: number;
  quantity: number;
  unitPrice: string;
  unitCost: string;
  totalAmount: string;
  totalCost: string;
  createdAt: string;
  productId: number;
  soldById: number;
  product?: Product;
  soldBy?: User;
  returnedAt?: string;
  returnReason?: string;
}

export interface Restock {
  id: number;
  quantity: number;
  unitCost: string;
  createdAt: string;
  productId: number;
  addedById: number;
  product?: Product;
  addedBy?: User;
}

export interface SalesSummary {
  totalSales: number;
  totalRevenue: string | number;
  totalCost: string | number;
  grossProfit: string | number;
}

export interface ProductSummary {
  productId: number;
  productName: string;
  totalQuantitySold: number;
  totalRevenue: string | number;
  totalProfit: string | number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}
