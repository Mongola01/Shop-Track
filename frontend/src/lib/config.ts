const getEnv = (key: string, fallback: string): string => {
  const value = import.meta.env[key];
  return value ?? fallback;
};

const getEnvNumber = (key: string, fallback: number): number => {
  const value = import.meta.env[key];
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const config = {
  currency: getEnv('VITE_CURRENCY_CODE', 'MWK'),
  taxRate: getEnvNumber('VITE_TAX_RATE', 0.05),
  lowStockThreshold: getEnvNumber('VITE_LOW_STOCK_THRESHOLD', 5),
  productLimit: getEnvNumber('VITE_PRODUCT_LIMIT', 200),
  minUsernameLength: getEnvNumber('VITE_MIN_USERNAME_LENGTH', 8),
  minPasswordLength: getEnvNumber('VITE_MIN_PASSWORD_LENGTH', 6),
  defaultRole: getEnv('VITE_DEFAULT_ROLE', 'Cashier') as 'Owner' | 'Manager' | 'Cashier' | 'Auditor',
};
