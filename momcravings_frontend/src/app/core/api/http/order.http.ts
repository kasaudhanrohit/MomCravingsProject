import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { CodPaymentStatus, Order, OrderQuery, OrderStatus, PlaceOrderRequest } from '../../models';
import { OrderApi } from '../order.api';
import { toHttpParams } from './http-params';

/** The API takes the customer from the token, never from the request, so customerId is unused here. */
@Injectable()
export class HttpOrderApi extends OrderApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.orders;
  private readonly myUrl = environment.apiBaseUrl + API.myOrders;

  place(_customerId: string, request: PlaceOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.url, request);
  }

  mine(_customerId: string): Observable<Order[]> {
    return this.http.get<Order[]>(this.myUrl);
  }

  get(_customerId: string, orderId: string): Observable<Order> {
    return this.http.get<Order>(`${this.myUrl}/${encodeURIComponent(orderId)}`);
  }

  cancel(_customerId: string, orderId: string): Observable<Order> {
    return this.http.post<Order>(`${this.myUrl}/${encodeURIComponent(orderId)}/cancel`, {});
  }

  list(query: OrderQuery): Observable<Order[]> {
    return this.http.get<Order[]>(this.url, { params: toHttpParams(query) });
  }

  getById(orderId: string): Observable<Order> {
    return this.http.get<Order>(this.one(orderId));
  }

  updateStatus(orderId: string, status: OrderStatus, note?: string): Observable<Order> {
    return this.http.patch<Order>(`${this.one(orderId)}/status`, { status, note: note || undefined });
  }

  assignDeliveryPerson(orderId: string, deliveryPersonId: string | null): Observable<Order> {
    return this.http.patch<Order>(`${this.one(orderId)}/delivery-person`, { deliveryPersonId });
  }

  setPaymentStatus(orderId: string, paymentStatus: CodPaymentStatus): Observable<Order> {
    return this.http.patch<Order>(`${this.one(orderId)}/payment`, { paymentStatus });
  }

  private one(orderId: string): string {
    return `${this.url}/${encodeURIComponent(orderId)}`;
  }
}
