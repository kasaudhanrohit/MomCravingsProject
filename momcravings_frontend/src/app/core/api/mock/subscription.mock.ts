import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_PLANS } from '../../data/plans.data';
import { SubscriptionPlan, SubscriptionPlanUpsertRequest } from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId } from '../../utils';
import { SubscriptionApi } from '../subscription.api';
import { MockCollection, mockCall } from './mock-backend';

@Injectable()
export class MockSubscriptionApi extends SubscriptionApi {
  private readonly plans = new MockCollection<SubscriptionPlan>(inject(StorageService), STORAGE_KEYS.plans, () => SEED_PLANS);

  listPlans(): Observable<SubscriptionPlan[]> {
    return mockCall(() => [...this.plans.all()].sort((a, b) => a.price - b.price));
  }

  createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return mockCall(() => this.plans.insert({ ...request, id: newId('p-') }));
  }

  updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return mockCall(() => this.plans.update(id, request, 'Plan'));
  }

  deletePlan(id: string): Observable<void> {
    return mockCall(() => this.plans.remove(id, 'Plan'));
  }
}
