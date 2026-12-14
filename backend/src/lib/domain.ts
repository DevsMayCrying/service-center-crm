export const Role = {
  ADMIN: 'ADMIN',
  TECHNICIAN: 'TECHNICIAN',
  CUSTOMER: 'CUSTOMER',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const OrderStatus = {
  NEW: 'NEW',
  DIAGNOSTICS: 'DIAGNOSTICS',
  REPAIR: 'REPAIR',
  READY: 'READY',
  ISSUED: 'ISSUED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const StockTransactionType = {
  IN: 'IN',
  OUT: 'OUT',
  ADJUSTMENT: 'ADJUSTMENT',
} as const;
export type StockTransactionType = (typeof StockTransactionType)[keyof typeof StockTransactionType];
