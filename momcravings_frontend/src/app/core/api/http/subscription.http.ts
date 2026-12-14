import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import {
  CodPaymentStatus,
  CustomerSubscription,
  SkipMealRequest,
  SubscribeRequest,
  SubscriptionPlan,
  SubscriptionPlanUpsertRequest,
  SubscriptionStatus,
} from '../../models';
import { SubscriptionAdminAction, SubscriptionApi } from '../subscription.api';
import { toHttpParams } from './http-params';

/** Customer endpoints take the customer from the token, so customerId is unused here. */
@Injectable()
export class HttpSubscriptionApi extends SubscriptionApi {
  private readonly http = inject(HttpClient);
  private readonly plansUrl = environment.apiBaseUrl + API.plans;
  private readonly subsUrl = environment.apiBaseUrl + API.subscriptions;
  private readonly myUrl = environment.apiBaseUrl + API.mySubscriptions;

  listPlans(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(this.plansUrl);
  }

  createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.http.post<SubscriptionPlan>(this.plansUrl, request);
  }

  updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.http.put<SubscriptionPlan>(`${this.plansUrl}/${id}`, request);
  }

  deletePlan(id: string): Observable<void> {
    return this.http.delete<void>(`${this.plansUrl}/${id}`);
  }

  subscribe(_customerId: string, request: SubscribeRequest): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(this.subsUrl, request);
  }

  mine(_customerId: string): Observable<CustomerSubscription[]> {
    return this.http.get<CustomerSubscription[]>(this.myUrl);
  }

  get(_customerId: string, id: string): Observable<CustomerSubscription> {
    return this.http.get<CustomerSubscription>(this.one(id));
  }

  skip(_customerId: string, id: string, request: SkipMealRequest): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(`${this.one(id)}/skip`, request);
  }

  pause(_customerId: string, id: string): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(`${this.one(id)}/pause`, {});
  }

  resume(_customerId: string, id: string): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(`${this.one(id)}/resume`, {});
  }

  cancel(_customerId: string, id: string): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(`${this.one(id)}/cancel`, {});
  }

  listAll(status?: SubscriptionStatus): Observable<CustomerSubscription[]> {
    return this.http.get<CustomerSubscription[]>(this.subsUrl, { params: toHttpParams({ status }) });
  }

  adminAction(id: string, action: SubscriptionAdminAction): Observable<CustomerSubscription> {
    return this.http.post<CustomerSubscription>(`${this.subsUrl}/${encodeURIComponent(id)}/${action}`, {});
  }

  setPaymentStatus(id: string, paymentStatus: CodPaymentStatus): Observable<CustomerSubscription> {
    return this.http.patch<CustomerSubscription>(`${this.subsUrl}/${encodeURIComponent(id)}/payment`, { paymentStatus });
  }

  private one(id: string): string {
    return `${this.myUrl}/${encodeURIComponent(id)}`;
  }
}
