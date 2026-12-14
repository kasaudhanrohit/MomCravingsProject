import { BusinessSettings, IsoDate, MealPeriod, MealType, Order, TimeSlot, Weekday } from '../models';
import { addDays, atTime, formatTime, parseIsoDate, toIsoDate } from './date';

/**
 * When an order can be scheduled. The Spring Boot API applies the same rules (OrderingRules.java)
 * and has the final say; keep both in step.
 *
 * - Each meal window (lunchFrom–lunchTo, dinnerFrom–dinnerTo) is split into one-hour slots; the last may be shorter.
 * - Orders can be scheduled for working days from today up to ORDER_DAYS_AHEAD days ahead.
 * - A meal on a date closes at its cut-off time (lunchCutoff / dinnerCutoff) on that date.
 */
export const ORDER_DAYS_AHEAD = 7;
const SLOT_MINUTES = 60;
const WEEKDAYS: Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const MEAL_PERIODS: MealPeriod[] = ['LUNCH', 'DINNER'];

export function slotsFor(settings: BusinessSettings, period: MealPeriod): TimeSlot[] {
  const from = toMinutes(period === 'LUNCH' ? settings.lunchFrom : settings.dinnerFrom);
  const to = toMinutes(period === 'LUNCH' ? settings.lunchTo : settings.dinnerTo);
  const slots: TimeSlot[] = [];
  for (let start = from; start < to; start += SLOT_MINUTES) {
    const a = hhmm(start);
    const b = hhmm(Math.min(start + SLOT_MINUTES, to));
    slots.push({ id: `${period}-${a}`, period, label: `${formatTime(a)} – ${formatTime(b)}`, start: a, end: b });
  }
  return slots;
}

export function findSlot(settings: BusinessSettings, slotId: string): TimeSlot | undefined {
  return MEAL_PERIODS.flatMap((p) => slotsFor(settings, p)).find((s) => s.id === slotId);
}

export function cutoffOf(settings: BusinessSettings, period: MealPeriod): string {
  return period === 'LUNCH' ? settings.lunchCutoff : settings.dinnerCutoff;
}

/** Why the meal can't be ordered for that date, or null when it can. Same messages as the API. */
export function closedReason(settings: BusinessSettings, date: IsoDate, period: MealPeriod, now = new Date()): string | null {
  const today = toIsoDate(now);
  if (date < today || date >= toIsoDate(addDays(parseIsoDate(today), ORDER_DAYS_AHEAD))) {
    return `Orders can be scheduled from today up to ${ORDER_DAYS_AHEAD - 1} days ahead.`;
  }
  if (!isWorkingDay(settings, date)) {
    return `Our kitchen is closed on ${weekdayName(date)}s.`;
  }
  const cutoff = cutoffOf(settings, period);
  if (now >= cutoffAt(settings, date, period)) {
    return `Orders for ${period.toLowerCase()} on ${date} closed at ${formatTime(cutoff)}.`;
  }
  return null;
}

export function isWorkingDay(settings: BusinessSettings, date: IsoDate): boolean {
  return settings.workingDays.includes(WEEKDAYS[parseIsoDate(date).getDay()]);
}

/** "Sunday" for a Sunday date. */
export function weekdayName(date: IsoDate): string {
  return WEEKDAY_NAMES[parseIsoDate(date).getDay()];
}

/** When the meal on that date stops taking orders and changes: the kitchen starts cooking. */
export function cutoffAt(settings: BusinessSettings, date: IsoDate, period: MealPeriod): Date {
  return atTime(date, cutoffOf(settings, period));
}

/** When the meal window on that date ends (lunchTo / dinnerTo). */
export function windowEndAt(settings: BusinessSettings, date: IsoDate, period: MealPeriod): Date {
  return atTime(date, period === 'LUNCH' ? settings.lunchTo : settings.dinnerTo);
}

/**
 * Whether the customer can still cancel: the kitchen hasn't confirmed past PENDING / CONFIRMED and the
 * meal's cut-off hasn't passed. Same rule as the API's OrderService.cancel().
 */
export function canCancelOrder(settings: BusinessSettings, order: Order, now = new Date()): boolean {
  return (order.status === 'PENDING' || order.status === 'CONFIRMED') && now < cutoffAt(settings, order.scheduledDate, order.slot.period);
}

/** Working days from today that still have at least one meal open for ordering. */
export function orderableDates(settings: BusinessSettings, now = new Date()): IsoDate[] {
  const start = parseIsoDate(toIsoDate(now));
  const dates: IsoDate[] = [];
  for (let i = 0; i < ORDER_DAYS_AHEAD; i++) {
    const date = toIsoDate(addDays(start, i));
    if (MEAL_PERIODS.some((p) => closedReason(settings, date, p, now) === null)) {
      dates.push(date);
    }
  }
  return dates;
}

/** Whether a dish with this meal type can be served in the period. */
export function servedIn(mealType: MealType, period: MealPeriod): boolean {
  return mealType === 'BOTH' || mealType === period;
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function hhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
