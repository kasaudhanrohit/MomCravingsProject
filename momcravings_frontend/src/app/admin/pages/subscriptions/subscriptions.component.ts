import { TitleCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SubscriptionAdminAction } from '../../../core/api/subscription.api';
import { CodPaymentStatus, CustomerSubscription, PlanDuration, PlanMealType, SubscriptionPlan, SubscriptionPlanUpsertRequest, SubscriptionStatus } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PLAN_MEAL_LABEL, SubscriptionService } from '../../../core/services/subscription.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, downloadCsv, toApiError, todayIso } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { applyServerErrors } from '../../../shared/form-errors';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { dateTimeLabel, dayLabel } from '../../admin-shared';

type Tab = 'subscriptions' | 'plans';
type StatusFilter = 'ALL' | SubscriptionStatus;

@Component({
  selector: 'app-admin-subscriptions',
  imports: [FormsModule, ReactiveFormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, PaginationComponent, StatusBadgeComponent, InrPipe, TitleCasePipe],
  templateUrl: './subscriptions.component.html',
})
export class AdminSubscriptionsComponent {
  private readonly admin = inject(AdminService);
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly mealLabel = PLAN_MEAL_LABEL;
  protected readonly tab = signal<Tab>('subscriptions');

  // ---- Customer subscriptions
  protected readonly subs = new Loadable<CustomerSubscription[]>([]);
  protected readonly status = signal<StatusFilter>('ACTIVE');
  protected readonly search = signal('');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly busyId = signal<string | null>(null);
  protected readonly selected = signal<CustomerSubscription | null>(null);
  protected readonly statuses: StatusFilter[] = ['ACTIVE', 'PAUSED', 'EXPIRED', 'CANCELLED', 'ALL'];
  private readonly today = todayIso();

  protected readonly counts = computed(() =>
    this.subs.data().reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.status]: (acc[s.status] ?? 0) + 1, ALL: (acc['ALL'] ?? 0) + 1 }), {}),
  );
  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.subs
      .data()
      .filter((s) => this.status() === 'ALL' || s.status === this.status())
      .filter((s) => !term || s.subscriptionNumber.toLowerCase().includes(term) || s.customerName.toLowerCase().includes(term) || s.planName.toLowerCase().includes(term));
  });
  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()));

  // ---- Plans
  protected readonly plans = new Loadable<SubscriptionPlan[]>([]);
  protected readonly editingPlan = signal<SubscriptionPlan | null>(null);
  protected readonly planFormOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: ['', Validators.maxLength(500)],
    mealType: ['LUNCH' as PlanMealType],
    duration: ['WEEKLY' as PlanDuration],
    validityDays: [7, [Validators.required, Validators.min(1), Validators.max(366)]],
    totalMeals: [6, [Validators.required, Validators.min(1), Validators.max(1000)]],
    price: [0, [Validators.required, Validators.min(1), Validators.max(1000000)]],
    mrp: [null as number | null, Validators.min(1)],
    benefits: [''],
    popular: [false],
    active: [true],
  });

  constructor() {
    this.subs.load(() => this.admin.subscriptions());
    this.plans.load(() => this.subscriptionService.allPlans());
  }

  protected setFilter(apply: () => void): void {
    apply();
    this.page.set(1);
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected bought(sub: CustomerSubscription): string {
    return dateTimeLabel(sub.createdAt);
  }

  protected percent(sub: CustomerSubscription): number {
    return Math.round((sub.mealsConsumed / Math.max(1, sub.totalMeals)) * 100);
  }

  protected upcoming(sub: CustomerSubscription): CustomerSubscription['schedule'] {
    return sub.schedule.filter((m) => m.status === 'SCHEDULED' && m.date >= this.today).slice(0, 6);
  }

  protected skipped(sub: CustomerSubscription): number {
    return sub.schedule.filter((m) => m.status === 'SKIPPED').length;
  }

  protected async act(sub: CustomerSubscription, action: SubscriptionAdminAction): Promise<void> {
    const text = {
      pause: { title: 'Pause', message: 'Upcoming meals that are still open are removed until it is resumed.', ok: 'Pause' },
      resume: { title: 'Resume', message: 'The meals still owed are scheduled again from the next open meal.', ok: 'Resume' },
      cancel: { title: 'Cancel', message: 'Upcoming meals are removed. Meals already being prepared are still delivered.', ok: 'Cancel subscription' },
    }[action];
    const ok = await this.confirm.confirm({
      title: `${text.title} ${sub.subscriptionNumber}?`,
      message: `${sub.customerName} · ${sub.planName}. ${text.message} Let the customer know.`,
      confirmText: text.ok,
      cancelText: 'Back',
      tone: action === 'cancel' ? 'danger' : 'primary',
    });
    if (ok) {
      this.run(sub, this.admin.subscriptionAction(sub.id, action), `Subscription ${action === 'cancel' ? 'cancelled' : action + 'd'}`);
    }
  }

  protected setPayment(sub: CustomerSubscription, status: CodPaymentStatus): void {
    this.run(sub, this.admin.setSubscriptionPayment(sub.id, status), status === 'COD_COLLECTED' ? 'Marked as collected' : 'Marked as not collected');
  }

  private run(sub: CustomerSubscription, request: ReturnType<AdminService['subscriptionAction']>, success: string): void {
    this.busyId.set(sub.id);
    request.subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.subs.data.update((list) => list.map((s) => (s.id === updated.id ? updated : s)));
        if (this.selected()?.id === updated.id) {
          this.selected.set(updated);
        }
        this.toast.success(success, updated.subscriptionNumber);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  protected exportCsv(): void {
    const columns = ['Subscription', 'Bought', 'Customer', 'Plan', 'Start', 'End', 'Meals', 'Delivered', 'Amount', 'Payment', 'Status'];
    downloadCsv(
      'subscriptions',
      columns,
      this.filtered().map((s) => ({
        Subscription: s.subscriptionNumber,
        Bought: dateTimeLabel(s.createdAt),
        Customer: s.customerName,
        Plan: s.planName,
        Start: s.startDate,
        End: s.endDate,
        Meals: s.totalMeals,
        Delivered: s.mealsConsumed,
        Amount: s.amountPaid,
        Payment: s.paymentStatus === 'COD_COLLECTED' ? 'Collected' : 'Due',
        Status: s.status,
      })),
    );
  }

  // ---- Plans

  protected perMeal(plan: SubscriptionPlan): number {
    return this.subscriptionService.perMealPrice(plan);
  }

  protected openPlan(plan: SubscriptionPlan | null): void {
    this.editingPlan.set(plan);
    this.formError.set(null);
    this.form.reset({
      name: plan?.name ?? '',
      description: plan?.description ?? '',
      mealType: plan?.mealType ?? 'LUNCH',
      duration: plan?.duration ?? 'WEEKLY',
      validityDays: plan?.validityDays ?? 7,
      totalMeals: plan?.totalMeals ?? 6,
      price: plan?.price ?? 0,
      mrp: plan?.mrp ?? null,
      benefits: (plan?.benefits ?? []).join('\n'),
      popular: plan?.popular ?? false,
      active: plan?.active ?? true,
    });
    this.planFormOpen.set(true);
  }

  protected savePlan(): void {
    const v = this.form.getRawValue();
    if (v.mrp !== null && v.mrp < v.price) {
      this.form.controls.mrp.setErrors({ belowPrice: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const request: SubscriptionPlanUpsertRequest = {
      name: v.name.trim(),
      description: v.description.trim(),
      mealType: v.mealType,
      duration: v.duration,
      validityDays: Number(v.validityDays),
      totalMeals: Number(v.totalMeals),
      price: Number(v.price),
      mrp: v.mrp ? Number(v.mrp) : undefined,
      benefits: v.benefits
        .split('\n')
        .map((b) => b.trim())
        .filter(Boolean),
      popular: v.popular,
      active: v.active,
    };
    const editing = this.editingPlan();
    this.saving.set(true);
    (editing ? this.subscriptionService.updatePlan(editing.id, request) : this.subscriptionService.createPlan(request)).subscribe({
      next: (plan) => {
        this.saving.set(false);
        this.planFormOpen.set(false);
        this.plans.data.update((list) => (editing ? list.map((p) => (p.id === plan.id ? plan : p)) : [...list, plan]).sort((a, b) => a.price - b.price));
        this.toast.success(editing ? 'Plan updated' : 'Plan added', plan.name);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const error = toApiError(err);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(error.detail);
        }
      },
    });
  }

  protected togglePlan(plan: SubscriptionPlan): void {
    const { id, ...rest } = plan;
    this.subscriptionService.updatePlan(id, { ...rest, active: !plan.active }).subscribe({
      next: (updated) => {
        this.plans.data.update((list) => list.map((p) => (p.id === id ? updated : p)));
        this.toast.success(updated.active ? `${updated.name} is on sale` : `${updated.name} hidden from customers`);
      },
      error: (err: unknown) => this.toast.error('Not updated', toApiError(err).detail),
    });
  }

  protected async removePlan(plan: SubscriptionPlan): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${plan.name}?`,
      message: "Customers who bought it keep their subscription. To stop selling it for now, switch it off instead.",
      confirmText: 'Delete plan',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.subscriptionService.deletePlan(plan.id).subscribe({
      next: () => {
        this.plans.data.update((list) => list.filter((p) => p.id !== plan.id));
        this.toast.success('Plan deleted', plan.name);
      },
      error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
    });
  }
}
