import { Address, IsoDate, IsoDateTime, MealPeriod } from './common.model';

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

export interface OrderQuery {
  search?: string;
  status?: OrderStatus;
  paymentMethod?: PaymentMethod;
  fulfilmentType?: FulfilmentType;
  date?: IsoDate;
  customerId?: string;
}
