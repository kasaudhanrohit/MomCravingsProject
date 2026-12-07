import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SubscriptionApi } from '../api/subscription.api';
import { PlanDuration, PlanMealType, SubscriptionPlan, SubscriptionPlanUpsertRequest } from '../models';

export const PLAN_MEAL_LABEL: Record<PlanMealType, string> = {
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  LUNCH_DINNER: 'Lunch + Dinner',
};

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly api = inject(SubscriptionApi);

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

  perMealPrice(plan: SubscriptionPlan): number {
    return Math.round(plan.price / plan.totalMeals);
  }

  savings(plan: SubscriptionPlan): number {
    return plan.mrp ? plan.mrp - plan.price : 0;
  }
}
