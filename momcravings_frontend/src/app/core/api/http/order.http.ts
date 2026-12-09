import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { Order, PlaceOrderRequest } from '../../models';
import { OrderApi } from '../order.api';

@Injectable()
export class HttpOrderApi extends OrderApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.orders;

  /** The API takes the customer from the token, not from the request. */
  place(_customerId: string, request: PlaceOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.url, request);
  }
}
