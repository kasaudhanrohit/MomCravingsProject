import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SubscriptionApi } from '../api/subscription.api';
import {
  CustomerSubscription,
  PlanDuration,
  PlanMealType,
  SkipMealRequest,
  SubscribeRequest,
  SubscriptionPlan,
  SubscriptionPlanUpsertRequest,
} from '../models';
import { AuthService } from './auth.service';

export const PLAN_MEAL_LABEL: Record<PlanMealType, string> = {
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  LUNCH_DINNER: 'Lunch + Dinner',
};

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly api = inject(SubscriptionApi);
  private readonly auth = inject(AuthService);

  /** Active plans for customers, cheapest first within each duration. */
  activePlans(duration?: PlanDuration): Observable<SubscriptionPlan[]> {
    return this.api.listPlans().pipe(
      map((plans) => plans.filter((p) => p.active && (!duration || p.duration === duration)).sort((a, b) => a.price - b.price)),
    );
  }

  /** Admin: every plan, inactive ones included. */
  allPlans(): Observable<SubscriptionPlan[]> {
    return this.api.listPlans();
  }

  createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.api.createPlan(request);
  }

  updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return this.api.updatePlan(id, request);
  }

  deletePlan(id: string): Observable<void> {
    return this.api.deletePlan(id);
  }

  /** Active plan by id, or undefined. */
  activePlan(id: string): Observable<SubscriptionPlan | undefined> {
    return this.activePlans().pipe(map((plans) => plans.find((p) => p.id === id)));
  }

  // ---- The signed-in customer's subscriptions

  subscribe(request: SubscribeRequest): Observable<CustomerSubscription> {
    return this.api.subscribe(this.customerId(), request);
  }

  mine(): Observable<CustomerSubscription[]> {
    return this.api.mine(this.customerId());
  }

  skip(id: string, request: SkipMealRequest): Observable<CustomerSubscription> {
    return this.api.skip(this.customerId(), id, request);
  }

  pause(id: string): Observable<CustomerSubscription> {
    return this.api.pause(this.customerId(), id);
  }

  resume(id: string): Observable<CustomerSubscription> {
    return this.api.resume(this.customerId(), id);
  }

  cancel(id: string): Observable<CustomerSubscription> {
    return this.api.cancel(this.customerId(), id);
  }

  perMealPrice(plan: SubscriptionPlan): number {
    return Math.round(plan.price / plan.totalMeals);
  }

  savings(plan: SubscriptionPlan): number {
    return plan.mrp ? plan.mrp - plan.price : 0;
  }

  private customerId(): string {
    const user = this.auth.currentUser();
    if (!user) {
      throw new Error('No signed-in user');
    }
    return user.id;
  }
}
