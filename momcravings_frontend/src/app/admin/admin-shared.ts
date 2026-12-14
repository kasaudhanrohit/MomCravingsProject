import { IsoDate, IsoDateTime } from '../core/models';
import { addDays, parseIsoDate, toIsoDate } from '../core/utils';

/** Date ranges offered above order, payment and report lists. The API accepts at most 120 days. */
export type RangePreset = 'today' | 'tomorrow' | 'next7' | 'last7' | 'last30' | 'thisMonth' | 'lastMonth' | 'last120' | 'custom';

export const RANGE_PRESETS: { id: RangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'tomorrow', label: 'Tomorrow' },
  { id: 'next7', label: 'Next 7 days' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'thisMonth', label: 'This month' },
  { id: 'lastMonth', label: 'Last month' },
  { id: 'last120', label: 'Last 120 days' },
  { id: 'custom', label: 'Custom dates' },
];

export const MAX_RANGE_DAYS = 120;

export interface DateRange {
  from: IsoDate;
  to: IsoDate;
}

/** The dates a preset covers, relative to `now`. 'custom' returns today. */
export function rangeFor(preset: RangePreset, now = new Date()): DateRange {
  const day = (offset: number) => toIsoDate(addDays(now, offset));
  switch (preset) {
    case 'tomorrow':
      return { from: day(1), to: day(1) };
    case 'next7':
      return { from: day(0), to: day(6) };
    case 'last7':
      return { from: day(-6), to: day(0) };
    case 'last30':
      return { from: day(-29), to: day(0) };
    case 'thisMonth':
      return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to: toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
    case 'lastMonth':
      return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 0)) };
    case 'last120':
      return { from: day(-MAX_RANGE_DAYS), to: day(0) };
    default:
      return { from: day(0), to: day(0) };
  }
}

/** A message when a custom range can't be sent to the API, otherwise null. */
export function rangeProblem(range: DateRange): string | null {
  if (!range.from || !range.to) {
    return 'Choose both dates.';
  }
  if (range.to < range.from) {
    return "'To' must be on or after 'From'.";
  }
  if (range.to > toIsoDate(addDays(parseIsoDate(range.from), MAX_RANGE_DAYS))) {
    return `Choose at most ${MAX_RANGE_DAYS} days.`;
  }
  return null;
}

/** "2026-12-14" -> "Mon, 14 Dec" (adds the year when it isn't this year). */
export function dayLabel(iso: IsoDate): string {
  const date = parseIsoDate(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: sameYear ? undefined : 'numeric' });
}

/** "14 Dec 2026, 9:05 am" */
export function dateTimeLabel(iso: IsoDateTime | undefined): string {
  if (!iso) {
    return '—';
  }
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

/** Splits a textarea of one-per-line (or comma separated) values into trimmed, non-empty entries. */
export function splitList(text: string): string[] {
  return text
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** For CSV file names: "orders-2026-12-01-to-2026-12-14". */
export function rangeSlug(prefix: string, range: DateRange): string {
  return range.from === range.to ? `${prefix}-${range.from}` : `${prefix}-${range.from}-to-${range.to}`;
}
