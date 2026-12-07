import { Observable } from 'rxjs';
import { SubscriptionPlan, SubscriptionPlanUpsertRequest } from '../models';

/** Subscription plans now; customer subscription endpoints are added in Phase 4. */
export abstract class SubscriptionApi {
  /** Every plan, inactive ones included, cheapest first. */
  abstract listPlans(): Observable<SubscriptionPlan[]>;
  abstract createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan>;
  abstract updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan>;
  abstract deletePlan(id: string): Observable<void>;
}
