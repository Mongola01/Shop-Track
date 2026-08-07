export enum NotificationType {
  SaleReceipt = 'SaleReceipt',
  LowStockAlert = 'LowStockAlert',
  DailyReport = 'DailyReport',
  SystemAlert = 'SystemAlert',
}

export enum NotificationStatus {
  Pending = 'Pending',
  Sent = 'Sent',
  Delivered = 'Delivered',
  Failed = 'Failed',
}

export enum NotificationChannel {
  Email = 'Email',
  InApp = 'InApp',
  Push = 'Push',
}
