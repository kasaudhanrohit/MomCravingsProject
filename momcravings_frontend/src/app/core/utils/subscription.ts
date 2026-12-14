import { BusinessSettings, CustomerSubscription, IsoDate, MealDelivery, MealPeriod, PlanMealType } from '../models';
import { addDays, parseIsoDate, toIsoDate } from './date';
import { cutoffAt, isWorkingDay, weekdayName, windowEndAt } from './ordering';

/**
 * How subscription meals are scheduled. The Spring Boot API applies the same rules
 * (SubscriptionRules.java, CustomerSubscription.java) and has the final say; keep both in step.
 *
 * - Meals fall on working days only. A LUNCH_DINNER plan gets lunch then dinner each day.
 * - A meal can be booked, skipped, paused or cancelled until its cut-off time.
 * - A subscription can start from today up to START_DAYS_AHEAD - 1 days ahead.
 * - A scheduled meal counts as delivered once its meal window (lunchTo / dinnerTo) has ended.
 */
export const START_DAYS_AHEAD = 14;
const MAX_SCAN_DAYS = 400;
const PERIOD_ORDER: Record<MealPeriod, number> = { LUNCH: 0, DINNER: 1 };

export function planPeriods(type: PlanMealType): MealPeriod[] {
  return type === 'LUNCH_DINNER' ? ['LUNCH', 'DINNER'] : [type];
}

/** The meal can still be booked or changed: a working day, before that meal's cut-off. */
export function isMealOpen(settings: BusinessSettings, date: IsoDate, period: MealPeriod, now = new Date()): boolean {
  return isWorkingDay(settings, date) && now < cutoffAt(settings, date, period);
}

export function isMealServed(settings: BusinessSettings, date: IsoDate, period: MealPeriod, now = new Date()): boolean {
  return now >= windowEndAt(settings, date, period);
}

/** Why a subscription can't start on that date, or null when it can. Same messages as the API. */
export function startClosedReason(settings: BusinessSettings, type: PlanMealType, start: IsoDate, now = new Date()): string | null {
  const today = toIsoDate(now);
  if (start < today || start >= toIsoDate(addDays(parseIsoDate(today), START_DAYS_AHEAD))) {
    return `A subscription can start from today up to ${START_DAYS_AHEAD - 1} days ahead.`;
  }
  if (!isWorkingDay(settings, start)) {
    return `Our kitchen is closed on ${weekdayName(start)}s.`;
  }
  if (!planPeriods(type).some((p) => isMealOpen(settings, start, p, now))) {
    return "Today's meals can no longer be booked. Please start from the next working day.";
  }
  return null;
}

/** Dates a subscription of this meal type can start on. */
export function startDates(settings: BusinessSettings, type: PlanMealType, now = new Date()): IsoDate[] {
  const today = parseIsoDate(toIsoDate(now));
  const dates: IsoDate[] = [];
  for (let i = 0; i < START_DAYS_AHEAD; i++) {
    const date = toIsoDate(addDays(today, i));
    if (startClosedReason(settings, type, date, now) === null) {
      dates.push(date);
    }
  }
  return dates;
}

/**
 * The next `count` open meals from `from`; on that first day, periods up to and including `after`
 * are left out (null keeps them all).
 */
export function scheduleMeals(
  settings: BusinessSettings,
  type: PlanMealType,
  from: IsoDate,
  after: MealPeriod | null,
  count: number,
  now = new Date(),
): MealDelivery[] {
  const meals: MealDelivery[] = [];
  const start = parseIsoDate(from);
  for (let day = 0; meals.length < count && day < MAX_SCAN_DAYS; day++) {
    const date = toIsoDate(addDays(start, day));
    for (const period of planPeriods(type)) {
      const alreadyCovered = day === 0 && after !== null && PERIOD_ORDER[period] <= PERIOD_ORDER[after];
      if (!alreadyCovered && meals.length < count && isMealOpen(settings, date, period, now)) {
        meals.push({ date, period, status: 'SCHEDULED' });
      }
    }
  }
  return meals;
}

/** A scheduled meal the customer can still skip. */
export function canSkipMeal(settings: BusinessSettings, sub: CustomerSubscription, meal: MealDelivery, now = new Date()): boolean {
  return sub.status === 'ACTIVE' && meal.status === 'SCHEDULED' && isMealOpen(settings, meal.date, meal.period, now);
}

/** Upcoming meals still to be served, in order. */
export function upcomingMeals(sub: CustomerSubscription): MealDelivery[] {
  return sub.schedule.filter((m) => m.status === 'SCHEDULED');
}
