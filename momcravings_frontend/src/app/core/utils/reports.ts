import { CustomerSubscription, IsoDate, Order, Report, ReportRow, ReportType } from '../models';
import { addDays, parseIsoDate, toIsoDate } from './date';

/**
 * Reports are built in the browser from the admin order and subscription lists: a home kitchen has a few
 * hundred orders a month, well within one GET /orders call (120 days, up to 2000 orders).
 */
export const REPORT_TYPES: { type: ReportType; label: string; hint: string }[] = [
  { type: 'DAILY_SALES', label: 'Daily sales', hint: 'Orders and revenue per day' },
  { type: 'WEEKLY_SALES', label: 'Weekly sales', hint: 'Per week, Monday to Sunday' },
  { type: 'MONTHLY_SALES', label: 'Monthly sales', hint: 'Per calendar month' },
  { type: 'LUNCH_SALES', label: 'Lunch sales', hint: 'Lunch orders per day' },
  { type: 'DINNER_SALES', label: 'Dinner sales', hint: 'Dinner orders per day' },
  { type: 'SUBSCRIPTION_REVENUE', label: 'Subscription revenue', hint: 'Plans bought in the period' },
  { type: 'COD_COLLECTION', label: 'Cash / UPI collection', hint: 'Collected and still due, per day' },
  { type: 'ONLINE_COLLECTION', label: 'Online collection', hint: 'Online payments (not offered yet)' },
];

const SALES_COLUMNS = ['Period', 'Orders', 'Dishes', 'Discount', 'Delivery', 'Revenue'];

/** Revenue counts every order that wasn't cancelled; its total includes delivery and is after discount. */
export function isRevenue(order: Order): boolean {
  return order.status !== 'CANCELLED';
}

export function revenueOf(orders: Order[]): number {
  return orders.filter(isRevenue).reduce((sum, o) => sum + o.total, 0);
}

export function buildReport(type: ReportType, orders: Order[], subscriptions: CustomerSubscription[], from: IsoDate, to: IsoDate): Report {
  const inRange = orders.filter((o) => o.scheduledDate >= from && o.scheduledDate <= to);
  const title = REPORT_TYPES.find((r) => r.type === type)?.label ?? type;
  switch (type) {
    case 'DAILY_SALES':
      return sales(type, title, inRange, (o) => o.scheduledDate, dayLabel);
    case 'LUNCH_SALES':
      return sales(type, title, inRange.filter((o) => o.slot.period === 'LUNCH'), (o) => o.scheduledDate, dayLabel);
    case 'DINNER_SALES':
      return sales(type, title, inRange.filter((o) => o.slot.period === 'DINNER'), (o) => o.scheduledDate, dayLabel);
    case 'WEEKLY_SALES':
      return sales(type, title, inRange, (o) => weekStart(o.scheduledDate), (key) => `Week of ${dayLabel(key)}`);
    case 'MONTHLY_SALES':
      return sales(type, title, inRange, (o) => o.scheduledDate.slice(0, 7), monthLabel);
    case 'SUBSCRIPTION_REVENUE':
      return subscriptionRevenue(type, title, subscriptions, from, to);
    case 'COD_COLLECTION':
      return codCollection(type, title, inRange, subscriptions, from, to);
    case 'ONLINE_COLLECTION':
      return { type, title, columns: ['Date', 'Transaction', 'Customer', 'Amount'], rows: [], total: 0 };
  }
}

function sales(type: ReportType, title: string, orders: Order[], keyOf: (o: Order) => string, label: (key: string) => string): Report {
  const groups = new Map<string, Order[]>();
  for (const o of orders.filter(isRevenue)) {
    const key = keyOf(o);
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  const rows: ReportRow[] = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => ({
      Period: label(key),
      Orders: list.length,
      Dishes: list.reduce((n, o) => n + o.items.reduce((q, i) => q + i.quantity, 0), 0),
      Discount: list.reduce((n, o) => n + o.discount, 0),
      Delivery: list.reduce((n, o) => n + o.deliveryCharge, 0),
      Revenue: revenueOf(list),
    }));
  return { type, title, columns: SALES_COLUMNS, rows, total: rows.reduce((n, r) => n + Number(r['Revenue']), 0) };
}

function subscriptionRevenue(type: ReportType, title: string, subs: CustomerSubscription[], from: IsoDate, to: IsoDate): Report {
  const rows: ReportRow[] = subs
    .filter((s) => s.status !== 'CANCELLED' || s.mealsConsumed > 0)
    .filter((s) => {
      const bought = toIsoDate(new Date(s.createdAt));
      return bought >= from && bought <= to;
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((s) => ({
      Bought: dayLabel(toIsoDate(new Date(s.createdAt))),
      Subscription: s.subscriptionNumber,
      Customer: s.customerName,
      Plan: s.planName,
      Status: s.status,
      Payment: s.paymentStatus === 'COD_COLLECTED' ? 'Collected' : 'Due',
      Amount: s.amountPaid,
    }));
  return {
    type,
    title,
    columns: ['Bought', 'Subscription', 'Customer', 'Plan', 'Status', 'Payment', 'Amount'],
    rows,
    total: rows.reduce((n, r) => n + Number(r['Amount']), 0),
  };
}

/** Orders by meal date; subscriptions by purchase date. Cancelled orders are left out. */
function codCollection(type: ReportType, title: string, orders: Order[], subs: CustomerSubscription[], from: IsoDate, to: IsoDate): Report {
  const days = new Map<string, { collected: number; due: number; count: number }>();
  const add = (day: string, amount: number, collected: boolean) => {
    const d = days.get(day) ?? { collected: 0, due: 0, count: 0 };
    d.count++;
    if (collected) {
      d.collected += amount;
    } else {
      d.due += amount;
    }
    days.set(day, d);
  };
  orders.filter((o) => isRevenue(o) && o.paymentMethod === 'COD').forEach((o) => add(o.scheduledDate, o.total, o.paymentStatus === 'COD_COLLECTED'));
  subs
    .filter((s) => s.paymentMethod === 'COD' && s.status !== 'CANCELLED')
    .forEach((s) => {
      const day = toIsoDate(new Date(s.createdAt));
      if (day >= from && day <= to) {
        add(day, s.amountPaid, s.paymentStatus === 'COD_COLLECTED');
      }
    });
  const rows: ReportRow[] = [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, d]) => ({ Date: dayLabel(day), Payments: d.count, Due: d.due, Collected: d.collected }));
  return { type, title, columns: ['Date', 'Payments', 'Due', 'Collected'], rows, total: rows.reduce((n, r) => n + Number(r['Collected']), 0) };
}

/** Monday of the date's week. */
export function weekStart(iso: IsoDate): IsoDate {
  const date = parseIsoDate(iso);
  return toIsoDate(addDays(date, -((date.getDay() + 6) % 7)));
}

function dayLabel(iso: IsoDate): string {
  return parseIsoDate(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function monthLabel(key: string): string {
  return parseIsoDate(`${key}-01`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
