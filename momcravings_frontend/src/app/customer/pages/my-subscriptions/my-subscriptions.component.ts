import { LowerCasePipe, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { CustomerSubscription, IsoDate, MealDelivery } from '../../../core/models';
import { ConfirmService } from '../../../core/services/confirm.service';
import { SettingsService } from '../../../core/services/settings.service';
import { PLAN_MEAL_LABEL, SubscriptionService } from '../../../core/services/subscription.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, canSkipMeal, parseIsoDate, toApiError, upcomingMeals } from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

/** Upcoming meals shown before "Show full schedule". */
const UPCOMING_SHOWN = 6;

@Component({
  selector: 'app-my-subscriptions',
  imports: [RouterLink, PageHeaderComponent, LoaderComponent, EmptyStateComponent, ErrorStateComponent, StatusBadgeComponent, InrPipe, LowerCasePipe],
  templateUrl: './my-subscriptions.component.html',
  styleUrl: './my-subscriptions.component.scss',
})
export class MySubscriptionsComponent {
  private readonly subscriptions = inject(SubscriptionService);
  private readonly settings = inject(SettingsService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly mealLabel = PLAN_MEAL_LABEL;
  protected readonly upcomingShown = UPCOMING_SHOWN;
  protected readonly subs = new Loadable<CustomerSubscription[]>([]);
  /** Subscription id with a request in flight (buttons disabled). */
  protected readonly busy = signal<string | null>(null);
  /** Subscription ids whose full schedule is expanded. */
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());
  /** Re-read every minute so Skip buttons disappear when a cut-off passes. */
  protected readonly now = signal(new Date());

  constructor() {
    this.subs.load(() => this.subscriptions.mine());
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.now.set(new Date()), 60_000);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }
  }

  protected upcoming(sub: CustomerSubscription): MealDelivery[] {
    return upcomingMeals(sub);
  }

  protected canSkip(sub: CustomerSubscription, meal: MealDelivery): boolean {
    return canSkipMeal(this.settings.settings(), sub, meal, this.now());
  }

  protected percent(sub: CustomerSubscription): number {
    return sub.totalMeals ? Math.round((sub.mealsConsumed / sub.totalMeals) * 100) : 0;
  }

  protected shortDate(date: IsoDate): string {
    return parseIsoDate(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  protected toggleSchedule(id: string): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  async skip(sub: CustomerSubscription, meal: MealDelivery): Promise<void> {
    const what = `${meal.period === 'LUNCH' ? 'lunch' : 'dinner'} on ${this.shortDate(meal.date)}`;
    const ok = await this.confirm.confirm({
      title: 'Skip this meal?',
      message: `We won't deliver ${what}. One extra meal is added at the end of your plan instead.`,
      confirmText: 'Skip meal',
      cancelText: 'Keep it',
    });
    if (ok) {
      this.run(sub, this.subscriptions.skip(sub.id, { date: meal.date, period: meal.period }), 'Meal skipped', `No delivery for ${what}.`);
    }
  }

  async pause(sub: CustomerSubscription): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Pause your subscription?',
      message: "Upcoming meals are put on hold. Meals already being prepared are still delivered. Resume any time and the rest are scheduled again.",
      confirmText: 'Pause',
      cancelText: 'Not now',
    });
    if (ok) {
      this.run(sub, this.subscriptions.pause(sub.id), 'Subscription paused', 'Resume it whenever you are ready.');
    }
  }

  resume(sub: CustomerSubscription): void {
    this.run(sub, this.subscriptions.resume(sub.id), 'Welcome back!', 'Your remaining meals are scheduled again.');
  }

  async cancel(sub: CustomerSubscription): Promise<void> {
    const ok = await this.confirm.confirm({
      title: 'Cancel your subscription?',
      message: `${sub.planName} will end and its upcoming meals will be removed. This can't be undone.`,
      confirmText: 'Cancel subscription',
      cancelText: 'Keep it',
      tone: 'danger',
    });
    if (ok) {
      this.run(sub, this.subscriptions.cancel(sub.id), 'Subscription cancelled');
    }
  }

  /** Sends one change and swaps the returned subscription into the list. */
  private run(sub: CustomerSubscription, request: Observable<CustomerSubscription>, title: string, message?: string): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(sub.id);
    request.pipe(finalize(() => this.busy.set(null))).subscribe({
      next: (updated) => {
        this.subs.data.update((list) => list.map((s) => (s.id === updated.id ? updated : s)));
        this.toast.success(title, message);
      },
      error: (err: unknown) => {
        this.toast.error('Something went wrong', toApiError(err).detail);
        this.subs.reload();
      },
    });
  }
}
