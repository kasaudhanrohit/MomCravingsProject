import { Observable } from 'rxjs';
import { Order, PlaceOrderRequest } from '../models';

/** Customer orders. Phase 4 adds listing and order details; Phase 5 the admin side. */
export abstract class OrderApi {
  /**
   * Places an order for the signed-in customer. The server recomputes every price, the coupon
   * discount and the delivery charge, and checks the slot's cut-off time.
   */
  abstract place(customerId: string, request: PlaceOrderRequest): Observable<Order>;
}
