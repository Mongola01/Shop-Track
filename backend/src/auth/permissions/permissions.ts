export enum Permission {
  // User management
  USERS_VIEW = 'users:view',
  USERS_CREATE = 'users:create',
  USERS_UPDATE = 'users:update',
  USERS_DEACTIVATE = 'users:deactivate',

  // System settings
  SETTINGS_MANAGE = 'settings:manage',

  // Products
  PRODUCTS_VIEW = 'products:view',
  PRODUCTS_CREATE = 'products:create',
  PRODUCTS_UPDATE = 'products:update',
  PRODUCTS_DELETE = 'products:delete',

  // Stock
  STOCK_VIEW = 'stock:view',
  STOCK_RECEIVE = 'stock:receive',
  STOCK_ADJUST = 'stock:adjust',
  STOCK_MOVEMENTS_VIEW = 'stock:movements:view',

  // Sales and returns
  SALES_CREATE = 'sales:create',
  SALES_VIEW_OWN = 'sales:view:own',
  SALES_VIEW_ALL = 'sales:view:all',
  SALES_CANCEL = 'sales:cancel',
  RETURNS_CREATE = 'returns:create',
  RETURNS_APPROVE = 'returns:approve',

  // Financial information
  COST_VIEW = 'cost:view',
  PROFIT_VIEW = 'profit:view',

  // Reports and auditing
  REPORTS_VIEW = 'reports:view',
  AUDIT_VIEW = 'audit:view',
}