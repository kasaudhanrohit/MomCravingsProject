import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { SubscriptionPlan } from '../../models';
import { SubscriptionApi } from '../subscription.api';

@Injectable()
export class HttpSubscriptionApi extends SubscriptionApi {
  private readonly http = inject(HttpClient);

  listPlans(): Observable<SubscriptionPlan[]> {
    return this.http.get<SubscriptionPlan[]>(environment.apiBaseUrl + API.plans);
  }
}
