import { Observable } from 'rxjs';
import { CustomerSubscription, SkipMealRequest, SubscribeRequest, SubscriptionPlan, SubscriptionPlanUpsertRequest } from '../models';

/** Subscription plans (admin-managed) and the signed-in customer's own subscriptions. */
export abstract class SubscriptionApi {
  /** Every plan, inactive ones included, cheapest first. */
  abstract listPlans(): Observable<SubscriptionPlan[]>;
  abstract createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan>;
  abstract updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan>;
  abstract deletePlan(id: string): Observable<void>;

  /** Buys a plan; rules in core/utils/subscription.ts. */
  abstract subscribe(customerId: string, request: SubscribeRequest): Observable<CustomerSubscription>;
  /** Newest first. Meals whose window has passed come back DELIVERED. */
  abstract mine(customerId: string): Observable<CustomerSubscription[]>;
  abstract get(customerId: string, id: string): Observable<CustomerSubscription>;
  /** Skips a scheduled meal before its cut-off; one meal is added at the end instead. */
  abstract skip(customerId: string, id: string, request: SkipMealRequest): Observable<CustomerSubscription>;
  /** Drops the upcoming meals (those still before their cut-off). */
  abstract pause(customerId: string, id: string): Observable<CustomerSubscription>;
  /** Schedules the meals still owed, from the next open meal. */
  abstract resume(customerId: string, id: string): Observable<CustomerSubscription>;
  abstract cancel(customerId: string, id: string): Observable<CustomerSubscription>;
}
