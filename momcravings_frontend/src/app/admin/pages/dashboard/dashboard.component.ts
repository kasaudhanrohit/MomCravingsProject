import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ORDER_STATUS_META } from '../../../core/constants';
import { CustomerSubscription, CustomerSummary, DeliveryPerson, MealPeriod, Order, OrderStatus, PickupLocation } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { Loadable, addDays, isRevenue, parseIsoDate, revenueOf, toIsoDate, todayIso } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { dateTimeLabel } from '../../admin-shared';
import { OrderDialogComponent } from '../../components/order-dialog.component';

interface DashboardData {
  orders: Order[];
  subscriptions: CustomerSubscription[];
  customers: CustomerSummary[];
  riders: DeliveryPerson[];
  pickupLocations: PickupLocation[];
}

interface CookLine {
  name: string;
  quantity: number;
}

const CHART_DAYS = 14;

@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, LoaderComponent, ErrorStateComponent, StatusBadgeComponent, InrPipe, OrderDialogComponent],
  templateUrl: './dashboard.component.html',
  styles: `
    .cook { display: grid; gap: 20px; }
    @media (min-width: 768px) { .cook { grid-template-columns: 1fr 1fr; } }
    .cook h4 { margin: 0 0 8px; }
    .cook__list { list-style: none; margin: 0; padding: 0; }
    .cook__list li { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-bottom: 1px dashed var(--mc-border); font-size: 0.9rem; }
    .cook__list li:last-child { border-bottom: 0; }
  `,
})
export class DashboardComponent {
  private readonly admin = inject(AdminService);

  protected readonly data = new Loadable<DashboardData | null>(null);
  protected readonly selected = signal<Order | null>(null);
  protected readonly periods: MealPeriod[] = ['LUNCH', 'DINNER'];
  protected readonly today = todayIso();
  protected readonly todayLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  private readonly orders = computed(() => this.data.data()?.orders ?? []);
  private readonly todays = computed(() => this.orders().filter((o) => o.scheduledDate === this.today));

  protected readonly stats = computed(() => {
    const d = this.data.data();
    const todays = this.todays().filter(isRevenue);
    const due = this.orders().filter((o) => isRevenue(o) && o.paymentStatus === 'COD_PENDING' && o.scheduledDate <= this.today);
    return {
      todaysOrders: todays.length,
      todaysRevenue: revenueOf(todays),
      pending: this.orders().filter((o) => o.status === 'PENDING').length,
      activeSubscriptions: (d?.subscriptions ?? []).filter((s) => s.status === 'ACTIVE').length,
      customers: d?.customers.length ?? 0,
      newCustomers: (d?.customers ?? []).filter((c) => c.user.createdAt >= addDays(new Date(), -30).toISOString()).length,
      cashDue: due.reduce((n, o) => n + o.total, 0),
      cashDueCount: due.length,
      delivered: this.todays().filter((o) => o.status === 'DELIVERED').length,
    };
  });

  /** Revenue per day for the last two weeks; bar height relative to the best day. */
  protected readonly chart = computed(() => {
    const days = Array.from({ length: CHART_DAYS }, (_, i) => toIsoDate(addDays(new Date(), i - CHART_DAYS + 1)));
    const values = days.map((day) => revenueOf(this.orders().filter((o) => o.scheduledDate === day)));
    const max = Math.max(1, ...values);
    return days.map((day, i) => ({
      day,
      value: values[i],
      percent: Math.round((values[i] / max) * 100),
      label: parseIsoDate(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    }));
  });
  protected readonly chartTotal = computed(() => this.chart().reduce((n, d) => n + d.value, 0));

  protected readonly statusBreakdown = computed(() => {
    const todays = this.todays();
    return (Object.keys(ORDER_STATUS_META) as OrderStatus[])
      .map((status) => ({ status, label: ORDER_STATUS_META[status].label, count: todays.filter((o) => o.status === status).length }))
      .filter((s) => s.count > 0)
      .map((s) => ({ ...s, percent: Math.round((s.count / Math.max(1, todays.length)) * 100) }));
  });

  /** What the kitchen cooks today: dishes from orders that aren't cancelled, plus tiffin meals. */
  protected readonly cookList = computed(() => {
    const result: Record<MealPeriod, { dishes: CookLine[]; tiffins: number }> = { LUNCH: { dishes: [], tiffins: 0 }, DINNER: { dishes: [], tiffins: 0 } };
    for (const period of ['LUNCH', 'DINNER'] as MealPeriod[]) {
      const totals = new Map<string, number>();
      for (const o of this.todays().filter((x) => isRevenue(x) && x.slot.period === period)) {
        for (const i of o.items) {
          totals.set(i.name, (totals.get(i.name) ?? 0) + i.quantity);
        }
      }
      result[period].dishes = [...totals.entries()].map(([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity);
      result[period].tiffins = (this.data.data()?.subscriptions ?? [])
        .filter((s) => s.status === 'ACTIVE')
        .reduce((n, s) => n + s.schedule.filter((m) => m.date === this.today && m.period === period && m.status !== 'SKIPPED').length, 0);
    }
    return result;
  });

  protected readonly recent = computed(() => [...this.orders()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8));

  constructor() {
    this.load();
  }

  protected load(): void {
    // Last 30 days plus the coming week, so pre-orders show up too.
    const range = { from: toIsoDate(addDays(new Date(), -29)), to: toIsoDate(addDays(new Date(), 7)) };
    this.data.load(() =>
      forkJoin({
        orders: this.admin.orders(range),
        subscriptions: this.admin.subscriptions(),
        customers: this.admin.customers(),
        riders: this.admin.riders(),
        pickupLocations: this.admin.pickupLocations(),
      }),
    );
  }

  protected changed(order: Order): void {
    this.data.data.update((d) => (d ? { ...d, orders: d.orders.map((o) => (o.id === order.id ? order : o)) } : d));
    this.selected.set(order);
  }

  protected placed(order: Order): string {
    return dateTimeLabel(order.createdAt);
  }
}
