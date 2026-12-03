import { Observable } from 'rxjs';
import { SubscriptionPlan } from '../models';

/** Subscription plans now; customer subscription endpoints are added in Phase 4. */
export abstract class SubscriptionApi {
  abstract listPlans(): Observable<SubscriptionPlan[]>;
}
