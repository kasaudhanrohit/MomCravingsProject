import { BusinessSettings, IsoDate, MealPeriod, MealType, TimeSlot, Weekday } from '../models';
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
  const day = parseIsoDate(date).getDay();
  if (!settings.workingDays.includes(WEEKDAYS[day])) {
    return `Our kitchen is closed on ${WEEKDAY_NAMES[day]}s.`;
  }
  const cutoff = cutoffOf(settings, period);
  if (now >= atTime(date, cutoff)) {
    return `Orders for ${period.toLowerCase()} on ${date} closed at ${formatTime(cutoff)}.`;
  }
  return null;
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
