import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CustomerSubscription, IsoDate, SubscriptionPlan } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { SettingsService } from '../../../core/services/settings.service';
import { PLAN_MEAL_LABEL, SubscriptionService } from '../../../core/services/subscription.service';
import { ToastService } from '../../../core/services/toast.service';
import { addDays, parseIsoDate, scheduleMeals, startDates, toApiError, toIsoDate } from '../../../core/utils';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { AddressDialogComponent } from '../address-dialog/address-dialog.component';

/**
 * Buys a plan: start date, delivery address and payment. Signed-out visitors are sent to sign in first
 * and come back to the same plan.
 */
@Component({
  selector: 'app-subscribe-dialog',
  imports: [RouterLink, ModalComponent, LoaderComponent, InrPipe, AddressDialogComponent],
  templateUrl: './subscribe-dialog.component.html',
  styleUrl: './subscribe-dialog.component.scss',
})
export class SubscribeDialogComponent {
  readonly plan = input<SubscriptionPlan | null>(null);
  readonly closed = output<void>();
  readonly subscribed = output<CustomerSubscription>();

  protected readonly auth = inject(AuthService);
  private readonly settings = inject(SettingsService);
  private readonly subscriptions = inject(SubscriptionService);
  private readonly toast = inject(ToastService);

  protected readonly mealLabel = PLAN_MEAL_LABEL;
  protected readonly startDate = signal<IsoDate | null>(null);
  protected readonly addressId = signal<string | null>(null);
  protected readonly addressDialogOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal('');

  protected readonly addresses = computed(() => this.auth.currentUser()?.addresses ?? []);
  protected readonly dates = computed(() => {
    const p = this.plan();
    return p ? startDates(this.settings.settings(), p.mealType) : [];
  });

  /** First and last meal for the chosen start, as the API will schedule them. */
  protected readonly preview = computed(() => {
    const p = this.plan();
    const start = this.startDate();
    if (!p || !start) {
      return null;
    }
    const meals = scheduleMeals(this.settings.settings(), p.mealType, start, null, p.totalMeals);
    return meals.length ? { first: meals[0], last: meals[meals.length - 1] } : null;
  });

  protected readonly returnUrl = computed(() => `/subscriptions?plan=${this.plan()?.id ?? ''}`);

  constructor() {
    // Fresh defaults whenever a plan is opened.
    effect(() => {
      const p = this.plan();
      untracked(() => {
        this.errorMessage.set('');
        this.startDate.set(p ? (this.dates()[0] ?? null) : null);
        const list = this.addresses();
        this.addressId.set(list.find((a) => a.isDefault)?.id ?? list[0]?.id ?? null);
      });
    });
  }

  protected dateLabel(date: IsoDate): { day: string; date: string } {
    const today = toIsoDate(new Date());
    const d = parseIsoDate(date);
    const day =
      date === today ? 'Today' : date === toIsoDate(addDays(parseIsoDate(today), 1)) ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' });
    return { day, date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) };
  }

  protected longDate(date: IsoDate): string {
    return parseIsoDate(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long' });
  }

  protected onAddressSaved(event: { address: { id: string } }): void {
    this.addressId.set(event.address.id);
    this.addressDialogOpen.set(false);
  }

  protected submit(): void {
    const p = this.plan();
    const startDate = this.startDate();
    const addressId = this.addressId();
    if (!p || !startDate || !addressId || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    this.subscriptions
      .subscribe({ planId: p.id, startDate, addressId, paymentMethod: 'COD' })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (sub) => {
          this.toast.success('Subscribed!', `${sub.planName} starts ${this.longDate(sub.startDate)}.`);
          this.subscribed.emit(sub);
        },
        error: (err: unknown) => this.errorMessage.set(toApiError(err).detail),
      });
  }
}
