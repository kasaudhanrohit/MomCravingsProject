import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SubscriptionPlan } from '../../../core/models';
import { PLAN_MEAL_LABEL, SubscriptionService } from '../../../core/services/subscription.service';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

@Component({
  selector: 'app-plan-card',
  imports: [RouterLink, InrPipe],
  template: `
    @let p = plan();
    <article class="plan" [class.plan--popular]="p.popular">
      @if (p.popular) {
        <span class="plan__ribbon"><i class="bi bi-fire"></i> Most popular</span>
      }
      <header>
        <span class="plan__type"><i class="bi" [class.bi-sun]="p.mealType === 'LUNCH'" [class.bi-moon-stars]="p.mealType === 'DINNER'" [class.bi-brightness-alt-high]="p.mealType === 'LUNCH_DINNER'"></i> {{ mealLabel() }}</span>
        <h3>{{ p.name }}</h3>
        <p>{{ p.description }}</p>
      </header>
      <div class="plan__price">
        <strong>{{ p.price | inr }}</strong>
        @if (p.mrp && p.mrp > p.price) {
          <s>{{ p.mrp | inr }}</s>
        }
      </div>
      <p class="plan__per">{{ perMeal() | inr }} per meal @if (savings()) { · <span class="text-accent">Save {{ savings() | inr }}</span> }</p>
      <ul class="plan__facts">
        <li><i class="bi bi-basket"></i> {{ p.totalMeals }} meals</li>
        <li><i class="bi bi-calendar-range"></i> {{ p.validityDays }} days validity</li>
      </ul>
      <ul class="plan__benefits">
        @for (b of p.benefits; track b) {
          <li><i class="bi bi-check-circle-fill"></i> {{ b }}</li>
        }
      </ul>
      <a class="btn btn-block" [class.btn-primary]="p.popular" [class.btn-outline]="!p.popular" routerLink="/subscriptions" [queryParams]="{ plan: p.id }">Subscribe Now</a>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .plan { position: relative; height: 100%; display: flex; flex-direction: column; padding: 28px 24px 24px; background: #fff; border: 1.5px solid var(--mc-border); border-radius: var(--mc-radius-lg); transition: box-shadow 0.2s, transform 0.2s; }
    .plan:hover { box-shadow: var(--mc-shadow-md); transform: translateY(-3px); }
    .plan--popular { border-color: var(--mc-primary); box-shadow: 0 10px 30px rgba(232, 121, 54, 0.15); }
    .plan__ribbon { position: absolute; top: -13px; left: 24px; padding: 4px 12px; border-radius: 999px; background: var(--mc-primary); color: #fff; font-size: 0.75rem; font-weight: 700; }
    .plan__type { display: inline-flex; gap: 6px; align-items: center; font-size: 0.78rem; font-weight: 600; color: var(--mc-accent); background: var(--mc-accent-soft); padding: 3px 10px; border-radius: 999px; }
    h3 { margin: 12px 0 6px; font-size: 1.2rem; }
    header p { color: var(--mc-muted); font-size: 0.88rem; margin-bottom: 16px; }
    .plan__price { display: flex; align-items: baseline; gap: 8px; }
    .plan__price strong { font-family: var(--mc-font-heading); font-size: 2rem; }
    .plan__price s { color: var(--mc-muted); }
    .plan__per { font-size: 0.85rem; color: var(--mc-muted); margin: 2px 0 14px; }
    .plan__facts { list-style: none; padding: 12px 0; margin: 0 0 12px; display: flex; gap: 16px; border-block: 1px dashed var(--mc-border); font-size: 0.85rem; font-weight: 600; }
    .plan__facts .bi { color: var(--mc-primary); margin-right: 4px; }
    .plan__benefits { list-style: none; padding: 0; margin: 0 0 20px; display: grid; gap: 8px; font-size: 0.88rem; flex: 1; }
    .plan__benefits .bi { color: var(--mc-accent); margin-right: 6px; }
  `,
})
export class PlanCardComponent {
  readonly plan = input.required<SubscriptionPlan>();
  private readonly subscriptions = inject(SubscriptionService);
  protected readonly mealLabel = computed(() => PLAN_MEAL_LABEL[this.plan().mealType]);
  protected readonly perMeal = computed(() => this.subscriptions.perMealPrice(this.plan()));
  protected readonly savings = computed(() => this.subscriptions.savings(this.plan()));
}
