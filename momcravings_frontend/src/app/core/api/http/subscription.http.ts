import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { SubscriptionPlan, SubscriptionPlanUpsertRequest } from '../../models';
import { SubscriptionApi } from '../subscription.api';

@Injectable()
export class HttpSubscriptionApi extends SubscriptionApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.plans;

  listPlans(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(this.url);
  }

  createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.http.post<SubscriptionPlan>(this.url, request);
  }

  updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.http.put<SubscriptionPlan>(`${this.url}/${id}`, request);
  }

  deletePlan(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
