import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_COUPONS } from '../../data/coupons.data';
import { SEED_DELIVERY_PERSONS } from '../../data/delivery-persons.data';
import { SEED_FOODS } from '../../data/foods.data';
import { SEED_PICKUP_LOCATIONS } from '../../data/pickup-locations.data';
import { SEED_SETTINGS } from '../../data/settings.data';
import { SEED_USERS } from '../../data/users.data';
import {
  BusinessSettings,
  CodPaymentStatus,
  Coupon,
  DeliveryPerson,
  FoodItem,
  Order,
  OrderItem,
  OrderQuery,
  OrderStatus,
  PickupLocation,
  PlaceOrderRequest,
  User,
} from '../../models';
import { StorageService } from '../../services/storage.service';
import {
  addDays,
  canCancelOrder,
  closedReason,
  deliveryChargeFor,
  evaluateCoupon,
  findSlot,
  isOrderFinished,
  newId,
  nextOrderStatuses,
  parseIsoDate,
  referenceNumber,
  servedIn,
  toIsoDate,
} from '../../utils';
import { OrderApi } from '../order.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

const MAX_QTY = 20;
// Same limits as the API's admin order list.
const MAX_RANGE_DAYS = 120;
const MAX_RESULTS = 2000;
const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * Same checks and messages as the API's OrderService. Users, dishes, coupons and settings are read
 * from storage on every call so changes made through the other mock services are picked up.
 */
@Injectable()
export class MockOrderApi extends OrderApi {
  private readonly storage = inject(StorageService);
  private readonly orders = new MockCollection<Order>(this.storage, STORAGE_KEYS.orders, () => []);

  place(customerId: string, request: PlaceOrderRequest): Observable<Order> {
    return mockCall(() => {
      const user = this.read<User[]>(STORAGE_KEYS.users, SEED_USERS).find((u) => u.id === customerId);
      if (!user) {
        throw apiError(401, 'Please sign in again.', 'Unauthorized');
      }
      if (user.status === 'BLOCKED') {
        throw apiError(403, 'Your account has been blocked. Please contact support.', 'Account blocked');
      }
      if (request.paymentMethod === 'ONLINE') {
        throw apiError(400, "Online payment isn't available yet. Please choose Cash on Delivery.", 'Payment method unavailable', {
          paymentMethod: 'Not available yet',
        });
      }
      const settings: BusinessSettings = { ...SEED_SETTINGS, ...this.storage.get<BusinessSettings>(STORAGE_KEYS.settings) };

      const slot = findSlot(settings, request.slotId);
      if (!slot) {
        throw apiError(400, 'Please choose one of the listed time slots.', 'Invalid time slot', { slotId: 'Unknown slot' });
      }
      const closed = closedReason(settings, request.scheduledDate, slot.period);
      if (closed) {
        throw apiError(400, closed, 'Time slot unavailable', { scheduledDate: 'Not available' });
      }

      if (!request.items.length || request.items.length > 30) {
        throw apiError(400, 'Please correct the highlighted fields.', 'Validation failed', { items: 'must have 1 to 30 dishes' });
      }
      if (new Set(request.items.map((i) => i.foodId)).size !== request.items.length) {
        throw apiError(400, 'Each dish can appear only once in an order.', 'Invalid order');
      }
      const foods = new Map(this.read<FoodItem[]>(STORAGE_KEYS.foods, SEED_FOODS).map((f) => [f.id, f]));
      const items: OrderItem[] = request.items.map(({ foodId, quantity }) => {
        const food = foods.get(foodId);
        if (!food || !food.available) {
          throw apiError(409, `${food?.name ?? 'A dish in your cart'} is no longer available. Please update your cart.`, 'Item unavailable');
        }
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY) {
          throw apiError(400, 'Please correct the highlighted fields.', 'Validation failed', { quantity: `must be 1 to ${MAX_QTY}` });
        }
        if (!servedIn(food.mealType, slot.period)) {
          const when = food.mealType.toLowerCase();
          throw apiError(400, `${food.name} is only served at ${when}. Please pick a ${when} slot or remove it.`, 'Item not served then');
        }
        return { foodId, name: food.name, unitPrice: food.price, quantity, lineTotal: food.price * quantity };
      });
      const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);
      if (subtotal < settings.minimumOrderAmount) {
        throw apiError(400, `The minimum order value is ${inr(settings.minimumOrderAmount)}.`, 'Order too small');
      }

      let discount = 0;
      let couponCode: string | undefined;
      if (request.couponCode?.trim()) {
        const code = request.couponCode.trim().toUpperCase();
        const coupon = this.read<Coupon[]>(STORAGE_KEYS.coupons, SEED_COUPONS).find((c) => c.code === code);
        const result = evaluateCoupon(coupon, subtotal);
        if (!result.valid) {
          throw apiError(400, result.message, 'Coupon not applied', { couponCode: 'Not valid' });
        }
        discount = result.discount;
        couponCode = code;
      }

      const order: Order = {
        id: newId('o-'),
        orderNumber: this.newOrderNumber(),
        customerId: user.id,
        customerName: user.fullName,
        customerMobile: user.mobile,
        items,
        subtotal,
        discount,
        couponCode,
        deliveryCharge: deliveryChargeFor(settings, subtotal - discount, request.fulfilmentType),
        total: 0,
        fulfilmentType: request.fulfilmentType,
        scheduledDate: request.scheduledDate,
        slot,
        paymentMethod: request.paymentMethod,
        paymentStatus: 'COD_PENDING',
        status: 'PENDING',
        history: [{ status: 'PENDING', at: new Date().toISOString(), note: 'Order placed' }],
        notes: request.notes?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      order.total = order.subtotal - order.discount + order.deliveryCharge;

      if (request.fulfilmentType === 'DELIVERY') {
        order.deliveryAddress = user.addresses.find((a) => a.id === request.addressId);
        if (!order.deliveryAddress) {
          throw apiError(400, 'Please choose one of your saved delivery addresses.', 'Address required', { addressId: 'Unknown address' });
        }
      } else {
        const locations = this.read<PickupLocation[]>(STORAGE_KEYS.pickupLocations, SEED_PICKUP_LOCATIONS);
        const id = request.pickupLocationId;
        if (!id || !settings.pickupLocationIds.includes(id) || !locations.some((l) => l.id === id)) {
          throw apiError(400, 'Please choose one of the listed pickup points.', 'Pickup point required', { pickupLocationId: 'Unknown pickup point' });
        }
        order.pickupLocationId = id;
      }
      return this.orders.insert(order);
    });
  }

  mine(customerId: string): Observable<Order[]> {
    return mockCall(() =>
      this.orders
        .all()
        .filter((o) => o.customerId === customerId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  get(customerId: string, orderId: string): Observable<Order> {
    return mockCall(() => this.own(customerId, orderId));
  }

  cancel(customerId: string, orderId: string): Observable<Order> {
    return mockCall(() => {
      const order = this.own(customerId, orderId);
      if (order.status !== 'PENDING' && order.status !== 'CONFIRMED') {
        throw apiError(409, `This order is already ${order.status.toLowerCase().replace(/_/g, ' ')}.`, "Order can't be cancelled");
      }
      const settings: BusinessSettings = { ...SEED_SETTINGS, ...this.storage.get<BusinessSettings>(STORAGE_KEYS.settings) };
      if (!canCancelOrder(settings, order)) {
        throw apiError(409, 'The kitchen has started preparing this meal. Please call us if you need to change it.', "Order can't be cancelled");
      }
      const at = new Date().toISOString();
      return this.orders.update(order.id, {
        status: 'CANCELLED',
        history: [...order.history, { status: 'CANCELLED', at, note: 'Cancelled by customer' }],
      });
    });
  }

  list(query: OrderQuery): Observable<Order[]> {
    return mockCall(() => {
      if (query.to < query.from || query.to > toIsoDate(addDays(parseIsoDate(query.from), MAX_RANGE_DAYS))) {
        throw apiError(400, `'to' must be on or after 'from' and at most ${MAX_RANGE_DAYS} days later.`, 'Invalid range');
      }
      const term = query.search?.trim().toLowerCase() ?? '';
      return this.orders
        .all()
        .filter((o) => o.scheduledDate >= query.from && o.scheduledDate <= query.to)
        .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, MAX_RESULTS)
        .filter((o) => !query.status || o.status === query.status)
        .filter(
          (o) => !term || o.orderNumber.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term) || o.customerMobile.includes(term),
        );
    });
  }

  getById(orderId: string): Observable<Order> {
    return mockCall(() => this.orders.get(orderId, 'Order'));
  }

  updateStatus(orderId: string, status: OrderStatus, note?: string): Observable<Order> {
    return mockCall(() => {
      const order = this.orders.get(orderId, 'Order');
      const allowed = nextOrderStatuses(order.fulfilmentType, order.status);
      if (!allowed.includes(status)) {
        const label = (s: OrderStatus) => s.toLowerCase().replace(/_/g, ' ');
        const detail = allowed.length
          ? `A ${label(order.status)} order can move to: ${allowed.map(label).join(', ')}.`
          : `This order is already ${label(order.status)}.`;
        throw apiError(409, detail, 'Status not allowed', { status: 'Not allowed' });
      }
      const text = note?.trim() || (status === 'CANCELLED' ? 'Cancelled by the kitchen' : undefined);
      const collected = status === 'DELIVERED' && order.paymentMethod === 'COD';
      return this.orders.update(order.id, {
        status,
        paymentStatus: collected ? 'COD_COLLECTED' : order.paymentStatus,
        history: [...order.history, { status, at: new Date().toISOString(), note: text }],
      });
    });
  }

  assignDeliveryPerson(orderId: string, deliveryPersonId: string | null): Observable<Order> {
    return mockCall(() => {
      const order = this.orders.get(orderId, 'Order');
      if (order.fulfilmentType !== 'DELIVERY') {
        throw apiError(400, "Pickup orders don't need a rider.", 'Not a delivery order');
      }
      if (isOrderFinished(order.status)) {
        throw apiError(409, `This order is already ${order.status.toLowerCase()}.`, 'Order finished');
      }
      if (deliveryPersonId) {
        const riders = this.read<DeliveryPerson[]>(STORAGE_KEYS.deliveryPersons, SEED_DELIVERY_PERSONS);
        if (!riders.some((r) => r.id === deliveryPersonId && r.active)) {
          throw apiError(400, 'Please choose one of the active riders.', 'Unknown rider', { deliveryPersonId: 'Unknown rider' });
        }
      }
      return this.orders.update(order.id, { deliveryPersonId: deliveryPersonId || undefined });
    });
  }

  setPaymentStatus(orderId: string, paymentStatus: CodPaymentStatus): Observable<Order> {
    return mockCall(() => this.orders.update(orderId, { paymentStatus }, 'Order'));
  }

  /** Someone else's order is reported as not found, like the API. */
  private own(customerId: string, orderId: string): Order {
    const order = this.orders.find(orderId);
    if (!order || order.customerId !== customerId) {
      throw apiError(404, 'Order not found.', 'Not found');
    }
    return order;
  }

  private read<T>(key: string, seed: T): T {
    return this.storage.get<T>(key) ?? seed;
  }

  private newOrderNumber(): string {
    let number: string;
    do {
      number = referenceNumber('MC');
    } while (this.orders.all().some((o) => o.orderNumber === number));
    return number;
  }
}
