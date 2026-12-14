import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_PLANS } from '../../data/plans.data';
import { SEED_SETTINGS } from '../../data/settings.data';
import { SEED_USERS } from '../../data/users.data';
import {
  BusinessSettings,
  CodPaymentStatus,
  CustomerSubscription,
  MealDelivery,
  SkipMealRequest,
  SubscribeRequest,
  SubscriptionPlan,
  SubscriptionPlanUpsertRequest,
  SubscriptionStatus,
  User,
} from '../../models';
import { StorageService } from '../../services/storage.service';
import { isMealOpen, isMealServed, newId, planPeriods, referenceNumber, scheduleMeals, startClosedReason, toIsoDate } from '../../utils';
import { SubscriptionAdminAction, SubscriptionApi } from '../subscription.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

const LIVE = new Set<CustomerSubscription['status']>(['ACTIVE', 'PAUSED']);

/** Same checks and messages as the API's SubscriptionService and CustomerSubscription. */
@Injectable()
export class MockSubscriptionApi extends SubscriptionApi {
  private readonly storage = inject(StorageService);
  private readonly plans = new MockCollection<SubscriptionPlan>(this.storage, STORAGE_KEYS.plans, () => SEED_PLANS);
  private readonly subs = new MockCollection<CustomerSubscription>(this.storage, STORAGE_KEYS.subscriptions, () => []);

  listPlans(): Observable<SubscriptionPlan[]> {
    return mockCall(() => [...this.plans.all()].sort((a, b) => a.price - b.price));
  }

  createPlan(request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return mockCall(() => this.plans.insert({ ...request, id: newId('p-') }));
  }

  updatePlan(id: string, request: SubscriptionPlanUpsertRequest): Observable<SubscriptionPlan> {
    return mockCall(() => this.plans.update(id, request, 'Plan'));
  }

  deletePlan(id: string): Observable<void> {
    return mockCall(() => this.plans.remove(id, 'Plan'));
  }

  subscribe(customerId: string, request: SubscribeRequest): Observable<CustomerSubscription> {
    return mockCall(() => {
      const user = (this.storage.get<User[]>(STORAGE_KEYS.users) ?? SEED_USERS).find((u) => u.id === customerId);
      if (!user) {
        throw apiError(401, 'Please sign in again.', 'Unauthorized');
      }
      if (request.paymentMethod === 'ONLINE') {
        throw apiError(400, "Online payment isn't available yet. Please choose Cash on Delivery.", 'Payment method unavailable', {
          paymentMethod: 'Not available yet',
        });
      }
      const plan = this.plans.find(request.planId);
      if (!plan?.active) {
        throw apiError(400, 'This plan is no longer offered. Please choose another plan.', 'Plan unavailable', { planId: 'Unknown plan' });
      }
      const address = user.addresses.find((a) => a.id === request.addressId);
      if (!address) {
        throw apiError(400, 'Please choose one of your saved delivery addresses.', 'Address required', { addressId: 'Unknown address' });
      }
      const settings = this.settings();
      const now = new Date();
      const closed = startClosedReason(settings, plan.mealType, request.startDate, now);
      if (closed) {
        throw apiError(400, closed, 'Start date unavailable', { startDate: 'Not available' });
      }
      const wanted = planPeriods(plan.mealType);
      const overlap = this.settledFor(customerId, settings, now).some(
        (s) => LIVE.has(s.status) && planPeriods(s.mealType).some((p) => wanted.includes(p)),
      );
      if (overlap) {
        const meal = wanted.length > 1 ? 'lunch or dinner' : wanted[0].toLowerCase();
        throw apiError(409, `You already have a ${meal} subscription. Cancel it or let it finish before starting another.`, 'Already subscribed', {
          planId: 'Overlaps an existing subscription',
        });
      }
      const schedule = scheduleMeals(settings, plan.mealType, request.startDate, null, plan.totalMeals, now);
      if (schedule.length < plan.totalMeals) {
        throw apiError(400, "The kitchen's working days don't leave room for this plan.", "Can't schedule meals");
      }
      return this.subs.insert({
        id: newId('s-'),
        subscriptionNumber: this.newNumber(),
        customerId: user.id,
        customerName: user.fullName,
        planId: plan.id,
        planName: plan.name,
        mealType: plan.mealType,
        startDate: schedule[0].date,
        endDate: schedule[schedule.length - 1].date,
        totalMeals: plan.totalMeals,
        mealsConsumed: 0,
        status: 'ACTIVE',
        amountPaid: plan.price,
        paymentMethod: request.paymentMethod,
        paymentStatus: 'COD_PENDING',
        deliveryAddress: address,
        schedule,
        createdAt: now.toISOString(),
      });
    });
  }

  mine(customerId: string): Observable<CustomerSubscription[]> {
    return mockCall(() => this.settledFor(customerId, this.settings(), new Date()));
  }

  get(customerId: string, id: string): Observable<CustomerSubscription> {
    return this.change(customerId, id, (sub) => sub);
  }

  skip(customerId: string, id: string, request: SkipMealRequest): Observable<CustomerSubscription> {
    return this.change(customerId, id, (sub, settings, now) => {
      requireStatus(sub, 'ACTIVE', "Only an active subscription's meals can be skipped.");
      const index = sub.schedule.findIndex((m) => m.date === request.date && m.period === request.period);
      if (index < 0 || sub.schedule[index].status !== 'SCHEDULED') {
        throw apiError(404, 'Scheduled meal not found.', 'Not found');
      }
      if (!isMealOpen(settings, request.date, request.period, now)) {
        throw apiError(409, 'The kitchen has started preparing this meal.', 'Too late to skip');
      }
      const meals = sub.schedule.map((m, i): MealDelivery => (i === index ? { ...m, status: 'SKIPPED' } : m));
      const last = meals[meals.length - 1];
      return withSchedule(sub, [...meals, ...scheduleMeals(settings, sub.mealType, last.date, last.period, 1, now)]);
    });
  }

  pause(customerId: string, id: string): Observable<CustomerSubscription> {
    return this.change(customerId, id, pause);
  }

  resume(customerId: string, id: string): Observable<CustomerSubscription> {
    return this.change(customerId, id, resume);
  }

  cancel(customerId: string, id: string): Observable<CustomerSubscription> {
    return this.change(customerId, id, cancel);
  }

  listAll(status?: SubscriptionStatus): Observable<CustomerSubscription[]> {
    return mockCall(() => {
      const settings = this.settings();
      const now = new Date();
      return this.subs
        .all()
        .map((s) => this.subs.update(s.id, settle(s, settings, now)))
        .filter((s) => !status || s.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 1000);
    });
  }

  adminAction(id: string, action: SubscriptionAdminAction): Observable<CustomerSubscription> {
    return this.change(null, id, { pause, resume, cancel }[action]);
  }

  setPaymentStatus(id: string, paymentStatus: CodPaymentStatus): Observable<CustomerSubscription> {
    return this.change(null, id, (sub) => ({ ...sub, paymentStatus }));
  }

  /**
   * Loads the subscription (the customer's own, or any for the admin when customerId is null), settles it,
   * applies the change and stores the result.
   */
  private change(
    customerId: string | null,
    id: string,
    apply: (sub: CustomerSubscription, settings: BusinessSettings, now: Date) => CustomerSubscription,
  ): Observable<CustomerSubscription> {
    return mockCall(() => {
      const existing = this.subs.find(id);
      if (!existing || (customerId !== null && existing.customerId !== customerId)) {
        throw apiError(404, 'Subscription not found.', 'Not found');
      }
      const settings = this.settings();
      const now = new Date();
      return this.subs.update(id, apply(settle(existing, settings, now), settings, now));
    });
  }

  private settledFor(customerId: string, settings: BusinessSettings, now: Date): CustomerSubscription[] {
    return this.subs
      .all()
      .filter((s) => s.customerId === customerId)
      .map((s) => this.subs.update(s.id, settle(s, settings, now)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private settings(): BusinessSettings {
    return { ...SEED_SETTINGS, ...this.storage.get<BusinessSettings>(STORAGE_KEYS.settings) };
  }

  private newNumber(): string {
    let number: string;
    do {
      number = referenceNumber('SUB');
    } while (this.subs.all().some((s) => s.subscriptionNumber === number));
    return number;
  }
}

/** Meals whose window has ended count as delivered; an ACTIVE subscription with none left expires. */
function settle(sub: CustomerSubscription, settings: BusinessSettings, now: Date): CustomerSubscription {
  const schedule = sub.schedule.map(
    (m): MealDelivery => (m.status === 'SCHEDULED' && isMealServed(settings, m.date, m.period, now) ? { ...m, status: 'DELIVERED' } : m),
  );
  const settled = withSchedule(sub, schedule);
  return sub.status === 'ACTIVE' && !schedule.some((m) => m.status === 'SCHEDULED') ? { ...settled, status: 'EXPIRED' } : settled;
}

/** Scheduled meals still before their cut-off are removed. */
function dropUpcoming(sub: CustomerSubscription, settings: BusinessSettings, now: Date): MealDelivery[] {
  return sub.schedule.filter((m) => m.status !== 'SCHEDULED' || !isMealOpen(settings, m.date, m.period, now));
}

function withSchedule(sub: CustomerSubscription, schedule: MealDelivery[]): CustomerSubscription {
  return {
    ...sub,
    schedule,
    mealsConsumed: schedule.filter((m) => m.status === 'DELIVERED').length,
    endDate: schedule.length ? schedule[schedule.length - 1].date : sub.endDate,
  };
}

function requireStatus(sub: CustomerSubscription, status: CustomerSubscription['status'], detail: string): void {
  if (sub.status !== status) {
    throw apiError(409, detail, 'Not allowed');
  }
}

function pause(sub: CustomerSubscription, settings: BusinessSettings, now: Date): CustomerSubscription {
  requireStatus(sub, 'ACTIVE', 'Only an active subscription can be paused.');
  const kept = dropUpcoming(sub, settings, now);
  if (kept.length === sub.schedule.length) {
    throw apiError(409, 'There are no upcoming meals left to pause.', 'Nothing to pause');
  }
  return { ...withSchedule(sub, kept), status: 'PAUSED', pausedOn: toIsoDate(now) };
}

/** Schedules the meals still owed from the next open meal after the last one kept. */
function resume(sub: CustomerSubscription, settings: BusinessSettings, now: Date): CustomerSubscription {
  requireStatus(sub, 'PAUSED', 'Only a paused subscription can be resumed.');
  const owed = sub.totalMeals - sub.schedule.filter((m) => m.status !== 'SKIPPED').length;
  const today = toIsoDate(now);
  const last = sub.schedule[sub.schedule.length - 1];
  const afterLast = !!last && last.date >= today;
  const added = scheduleMeals(settings, sub.mealType, afterLast ? last.date : today, afterLast ? last.period : null, owed, now);
  return { ...withSchedule(sub, [...sub.schedule, ...added]), status: 'ACTIVE', pausedOn: undefined };
}

function cancel(sub: CustomerSubscription, settings: BusinessSettings, now: Date): CustomerSubscription {
  if (!LIVE.has(sub.status) && sub.status !== 'PENDING') {
    throw apiError(409, 'This subscription has already ended.', "Subscription can't be cancelled");
  }
  return { ...withSchedule(sub, dropUpcoming(sub, settings, now)), status: 'CANCELLED', pausedOn: undefined };
}
