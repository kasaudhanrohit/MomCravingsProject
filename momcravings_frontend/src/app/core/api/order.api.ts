import { Observable } from 'rxjs';
import { Order, PlaceOrderRequest } from '../models';

/** Customer orders. Phase 5 adds the admin side. */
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
}
