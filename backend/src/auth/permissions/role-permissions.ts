import { Role } from '@prisma/client';
import { Permission } from './permissions';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  Owner: Object.values(Permission),

  Manager: [
    Permission.PRODUCTS_VIEW,
    Permission.PRODUCTS_CREATE,
    Permission.PRODUCTS_UPDATE,
    Permission.PRODUCTS_DELETE,

    Permission.STOCK_VIEW,
    Permission.STOCK_RECEIVE,
    Permission.STOCK_ADJUST,
    Permission.STOCK_MOVEMENTS_VIEW,

    Permission.SALES_VIEW_ALL,
    Permission.SALES_CANCEL,
    Permission.RETURNS_CREATE,
    Permission.RETURNS_APPROVE,

    Permission.COST_VIEW,
    Permission.PROFIT_VIEW,
    Permission.REPORTS_VIEW,
    Permission.AUDIT_VIEW,
  ],

  Cashier: [
    Permission.PRODUCTS_VIEW,
    Permission.STOCK_VIEW,

    Permission.SALES_CREATE,
    Permission.SALES_VIEW_OWN,
    Permission.RETURNS_CREATE,
  ],

  Auditor: [
    Permission.PRODUCTS_VIEW,
    Permission.STOCK_VIEW,
    Permission.STOCK_MOVEMENTS_VIEW,

    Permission.SALES_VIEW_ALL,
    Permission.REPORTS_VIEW,
    Permission.AUDIT_VIEW,
  ],
};