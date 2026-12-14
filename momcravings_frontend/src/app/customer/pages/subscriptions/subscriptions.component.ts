import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CustomerSubscription, PlanDuration, SubscriptionPlan } from '../../../core/models';
import { SettingsService } from '../../../core/services/settings.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { Loadable, formatTime } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { PlanCardComponent } from '../../components/plan-card/plan-card.component';
import { SubscribeDialogComponent } from '../../components/subscribe-dialog/subscribe-dialog.component';

/** Public plan list. `?plan=<id>` (the plan cards' Subscribe button) opens the subscribe dialog. */
@Component({
  selector: 'app-subscriptions',
  imports: [RouterLink, PageHeaderComponent, LoaderComponent, ErrorStateComponent, PlanCardComponent, SubscribeDialogComponent],
  templateUrl: './subscriptions.component.html',
  styleUrl: './subscriptions.component.scss',
})
export class SubscriptionsComponent {
  /** Query parameter (withComponentInputBinding). */
  readonly plan = input<string | undefined>();

  private readonly subscriptions = inject(SubscriptionService);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly settings = inject(SettingsService);

  /** Every active plan; filtered by duration in the template so switching tabs needs no request. */
  protected readonly plans = new Loadable<SubscriptionPlan[]>([]);
  protected readonly duration = signal<PlanDuration>('MONTHLY');
  protected readonly shown = computed(() => this.plans.data().filter((p) => p.duration === this.duration()));

  /**
   * The plan being bought. Opened in the browser only: whether the visitor is signed in is known there,
   * so the server never renders a dialog the browser would replace.
   */
  protected readonly selected = computed(() => (this.browser ? (this.plans.data().find((p) => p.id === this.plan()) ?? null) : null));

  protected readonly cutoffs = computed(() => {
    const s = this.settings.settings();
    return { lunch: formatTime(s.lunchCutoff), dinner: formatTime(s.dinnerCutoff) };
  });

  constructor() {
    this.plans.load(() => this.subscriptions.activePlans());
    // Show the tab of a plan picked from elsewhere (e.g. the home page).
    effect(() => {
      const picked = this.plans.data().find((p) => p.id === this.plan());
      if (picked) {
        this.duration.set(picked.duration);
      }
    });
  }

  protected closeDialog(): void {
    void this.router.navigate([], { queryParams: { plan: null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  protected onSubscribed(_sub: CustomerSubscription): void {
    void this.router.navigateByUrl('/my-subscriptions');
  }
}
