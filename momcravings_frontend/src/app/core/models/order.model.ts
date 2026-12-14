import { Address, IsoDate, IsoDateTime, MealPeriod } from './common.model';
import { CodPaymentStatus } from './payment.model';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type FulfilmentType = 'DELIVERY' | 'PICKUP';
export type PaymentMethod = 'ONLINE' | 'COD';

export interface OrderItem {
  foodId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface TimeSlot {
  id: string;
  period: MealPeriod;
  label: string;
  start: string;
  end: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  at: IsoDateTime;
  note?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryCharge: number;
  total: number;
  fulfilmentType: FulfilmentType;
  deliveryAddress?: Address;
  pickupLocationId?: string;
  scheduledDate: IsoDate;
  slot: TimeSlot;
  paymentMethod: PaymentMethod;
  paymentId?: string;
  /** Cash / UPI collected on delivery or at pickup; set to COD_COLLECTED when the order is delivered. */
  paymentStatus: CodPaymentStatus;
  status: OrderStatus;
  history: OrderStatusEvent[];
  deliveryPersonId?: string;
  notes?: string;
  createdAt: IsoDateTime;
}

export interface PlaceOrderRequest {
  items: { foodId: string; quantity: number }[];
  couponCode?: string;
  fulfilmentType: FulfilmentType;
  addressId?: string;
  pickupLocationId?: string;
  scheduledDate: IsoDate;
  slotId: string;
  paymentMethod: PaymentMethod;
  notes?: string;
}

/** Admin order list (GET /orders): meals scheduled from `from` to `to`, at most 120 days apart. */
export interface OrderQuery {
  from: IsoDate;
  to: IsoDate;
  status?: OrderStatus;
  /** Matches the order number, customer name or mobile. */
  search?: string;
}
