import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { OrderApi } from '../api/order.api';
import { Order, PlaceOrderRequest } from '../models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly api = inject(OrderApi);
  private readonly auth = inject(AuthService);

  place(request: PlaceOrderRequest): Observable<Order> {
    const user = this.auth.currentUser();
    if (!user) {
      throw new Error('No signed-in user');
    }
    return this.api.place(user.id, request);
  }
}
