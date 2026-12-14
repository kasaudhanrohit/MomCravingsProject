import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderApi } from '../api/order.api';
import { Order, PlaceOrderRequest } from '../models';
import { AuthService } from './auth.service';

/** The signed-in customer's orders. */
@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(OrderApi);
  private readonly auth = inject(AuthService);

  place(request: PlaceOrderRequest): Observable<Order> {
    return this.api.place(this.customerId(), request);
  }

  mine(): Observable<Order[]> {
    return this.api.mine(this.customerId());
  }

  get(orderId: string): Observable<Order> {
    return this.api.get(this.customerId(), orderId);
  }

  cancel(orderId: string): Observable<Order> {
    return this.api.cancel(this.customerId(), orderId);
  }

  private customerId(): string {
    const user = this.auth.currentUser();
    if (!user) {
      throw new Error('No signed-in user');
    }
    return user.id;
  }
}
