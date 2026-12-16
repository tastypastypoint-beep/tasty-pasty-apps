export interface Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
}

export interface OrderItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  subtotal: number;
}

export type DeliveryModeLabel = "Cash Delivery" | "Due Delivery";
export type DeliveryType = "cash" | "due";
export type DiscountType = "amount" | "percent";
export type PaymentProvider = "bkash" | "nagad";

export interface OrderRecord {
  invoice: number;
  date: string;
  createdAt: string;
  year: string;
  month: string;
  yearMonth: string;
  customer: string;
  deliveryType: DeliveryModeLabel;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  due: number;
  dueSettled?: boolean;
  items: OrderItem[];
}

export interface PaymentQr {
  bkash: string;
  nagad: string;
}

export interface DiscountDetails {
  subtotal: number;
  discountAmount: number;
  netTotal: number;
  label: string;
}

export interface OrderStats {
  totalSales: number;
  cashReceived: number;
  totalDue: number;
}

export type SyncStatusMode = "local" | "live" | "offline";

export type KitchenOrderStatus = "pending" | "preparing" | "ready" | "served";

export interface KitchenOrder {
  invoice: number;
  date: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  customer: string;
  deliveryType: DeliveryModeLabel;
  note?: string;
  status: KitchenOrderStatus;
  items: OrderItem[];
}

export type AppViewMode = "pos" | "kitchen";

export interface ToastMessage {
  id: number;
  text: string;
  variant: "info" | "success" | "error";
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}
