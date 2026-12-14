import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { AccountStatus, CustomerSummary, User } from '../../models';
import { CustomerApi } from '../customer.api';

@Injectable()
export class HttpCustomerApi extends CustomerApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.customers;

  list(): Observable<CustomerSummary[]> {
    return this.http.get<CustomerSummary[]>(this.url);
  }

  setStatus(userId: string, status: AccountStatus): Observable<User> {
    return this.http.patch<User>(`${this.url}/${encodeURIComponent(userId)}/status`, { status });
  }
}
