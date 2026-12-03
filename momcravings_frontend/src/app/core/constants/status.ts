import { OrderStatus, PaymentStatus, SubscriptionStatus } from '../models';

export type Tone = 'primary' | 'success' | 'danger' | 'warning' | 'info' | 'muted';

export interface StatusMeta {
  label: string;
  tone: Tone;
  icon: string;
}

export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  PENDING: { label: 'Pending', tone: 'warning', icon: 'bi-hourglass-split' },
  CONFIRMED: { label: 'Confirmed', tone: 'info', icon: 'bi-check2-circle' },
  PREPARING: { label: 'Preparing', tone: 'primary', icon: 'bi-fire' },
  READY_FOR_PICKUP: { label: 'Ready for Pickup', tone: 'info', icon: 'bi-bag' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', tone: 'primary', icon: 'bi-truck' },
  DELIVERED: { label: 'Delivered', tone: 'success', icon: 'bi-check-circle-fill' },
  CANCELLED: { label: 'Cancelled', tone: 'danger', icon: 'bi-x-circle' },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, StatusMeta> = {
  PENDING: { label: 'Pending', tone: 'warning', icon: 'bi-hourglass-split' },
  SUCCESSFUL: { label: 'Successful', tone: 'success', icon: 'bi-check-circle' },
  FAILED: { label: 'Failed', tone: 'danger', icon: 'bi-x-circle' },
  REFUNDED: { label: 'Refunded', tone: 'muted', icon: 'bi-arrow-counterclockwise' },
  COD_PENDING: { label: 'COD Pending', tone: 'warning', icon: 'bi-cash' },
  COD_COLLECTED: { label: 'COD Collected', tone: 'success', icon: 'bi-cash-stack' },
};

export const SUBSCRIPTION_STATUS_META: Record<SubscriptionStatus, StatusMeta> = {
  PENDING: { label: 'Pending', tone: 'warning', icon: 'bi-hourglass-split' },
  ACTIVE: { label: 'Active', tone: 'success', icon: 'bi-play-circle' },
  PAUSED: { label: 'Paused', tone: 'warning', icon: 'bi-pause-circle' },
  EXPIRED: { label: 'Expired', tone: 'muted', icon: 'bi-clock-history' },
  CANCELLED: { label: 'Cancelled', tone: 'danger', icon: 'bi-x-circle' },
};

export const ALL_STATUS_META: Record<string, StatusMeta> = {
  ...ORDER_STATUS_META,
  ...PAYMENT_STATUS_META,
  ...SUBSCRIPTION_STATUS_META,
  ACTIVE: { label: 'Active', tone: 'success', icon: 'bi-check-circle' },
  INACTIVE: { label: 'Inactive', tone: 'muted', icon: 'bi-slash-circle' },
  BLOCKED: { label: 'Blocked', tone: 'danger', icon: 'bi-slash-circle' },
  AVAILABLE: { label: 'Available', tone: 'success', icon: 'bi-check-circle' },
  UNAVAILABLE: { label: 'Sold Out', tone: 'muted', icon: 'bi-slash-circle' },
};
