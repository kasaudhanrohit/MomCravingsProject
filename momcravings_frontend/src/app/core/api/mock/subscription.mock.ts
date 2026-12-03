import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_PLANS } from '../../data/plans.data';
import { SubscriptionPlan } from '../../models';
import { StorageService } from '../../services/storage.service';
import { SubscriptionApi } from '../subscription.api';
import { MockCollection, mockCall } from './mock-backend';

@Injectable()
export class MockSubscriptionApi extends SubscriptionApi {
  private readonly plans = new MockCollection<SubscriptionPlan>(inject(StorageService), STORAGE_KEYS.plans, () => SEED_PLANS);

  listPlans(): Observable<SubscriptionPlan[]> {
    return mockCall(() => this.plans.all());
  }
}
