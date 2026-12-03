import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { SubscriptionApi } from '../api/subscription.api';
import { PlanDuration, PlanMealType, SubscriptionPlan } from '../models';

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

  perMealPrice(plan: SubscriptionPlan): number {
    return Math.round(plan.price / plan.totalMeals);
  }

  savings(plan: SubscriptionPlan): number {
    return plan.mrp ? plan.mrp - plan.price : 0;
  }
}
