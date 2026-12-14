import { Observable } from 'rxjs';
import { CodPaymentStatus, Order, OrderQuery, OrderStatus, PlaceOrderRequest } from '../models';

/** Customer orders, and every order for the admin. */
export abstract class OrderApi {
  /**
   * Places an order for the signed-in customer. The server recomputes every price, the coupon
   * discount and the delivery charge, and checks the slot's cut-off time.
   */
  abstract place(customerId: string, request: PlaceOrderRequest): Observable<Order>;
  /** The customer's latest orders, newest first. */
  abstract mine(customerId: string): Observable<Order[]>;
  /** One of the customer's orders; another customer's order is a 404. */
  abstract get(customerId: string, orderId: string): Observable<Order>;
  /** Allowed while PENDING / CONFIRMED and before the meal's cut-off (canCancelOrder); otherwise 409. */
  abstract cancel(customerId: string, orderId: string): Observable<Order>;

  // ---- Admin

  /** Every customer's orders for meals in the range, newest meal first (at most 2000). */
  abstract list(query: OrderQuery): Observable<Order[]>;
  abstract getById(orderId: string): Observable<Order>;
  /** Forward along the order's flow or cancel (nextOrderStatuses); anything else is a 409. */
  abstract updateStatus(orderId: string, status: OrderStatus, note?: string): Observable<Order>;
  /** Open delivery orders only; null removes the rider. */
  abstract assignDeliveryPerson(orderId: string, deliveryPersonId: string | null): Observable<Order>;
  abstract setPaymentStatus(orderId: string, paymentStatus: CodPaymentStatus): Observable<Order>;
}
