import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { Order, PlaceOrderRequest } from '../../models';
import { OrderApi } from '../order.api';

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
}
