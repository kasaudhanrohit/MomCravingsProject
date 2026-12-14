import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { CodPaymentStatus, CustomerSubscription, IsoDate, Order } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, downloadCsv, toApiError, toIsoDate } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { DateRange, RANGE_PRESETS, RangePreset, dayLabel, rangeFor, rangeProblem, rangeSlug } from '../../admin-shared';

/** One amount to collect: an order (due on its meal date) or a subscription (due with the first meal). */
interface PaymentRow {
  id: string;
  kind: 'ORDER' | 'SUBSCRIPTION';
  reference: string;
  customer: string;
  mobile?: string;
  date: IsoDate;
  detail: string;
  amount: number;
  status: CodPaymentStatus;
}

interface PaymentData {
  orders: Order[];
  subscriptions: CustomerSubscription[];
}

@Component({
  selector: 'app-admin-payments',
  imports: [FormsModule, LoaderComponent, ErrorStateComponent, PaginationComponent, StatusBadgeComponent, InrPipe],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Payments</h2>
          <p>Cash / UPI collected by riders, at pickup, or with a subscription's first meal. Cancelled orders and subscriptions are left out.</p>
        </div>
        <div class="adm-head__actions">
          <button type="button" class="btn btn-light btn-sm" (click)="load()" [disabled]="data.loading()"><i class="bi bi-arrow-clockwise"></i> Refresh</button>
          <button type="button" class="btn btn-light btn-sm" (click)="exportCsv()" [disabled]="!filtered().length"><i class="bi bi-download"></i> Export CSV</button>
        </div>
      </div>

      <div class="adm-toolbar">
        <select class="select" [ngModel]="preset()" (ngModelChange)="choosePreset($event)" aria-label="Date range">
          @for (p of presets; track p.id) {
            <option [value]="p.id">{{ p.label }}</option>
          }
        </select>
        @if (preset() === 'custom') {
          <input class="input" type="date" [ngModel]="custom().from" (ngModelChange)="setCustom('from', $event)" aria-label="From" />
          <input class="input" type="date" [ngModel]="custom().to" (ngModelChange)="setCustom('to', $event)" aria-label="To" />
          <button type="button" class="btn btn-primary btn-sm" (click)="applyCustom()">Show</button>
          @if (problem()) {
            <span class="field-error">{{ problem() }}</span>
          }
        }
        <select class="select" [ngModel]="kind()" (ngModelChange)="setFilter(() => kind.set($event))" aria-label="Type">
          <option value="">Orders &amp; subscriptions</option>
          <option value="ORDER">Orders</option>
          <option value="SUBSCRIPTION">Subscriptions</option>
        </select>
        <div class="adm-tabs">
          <button type="button" class="adm-tab" [class.is-active]="status() === ''" (click)="setFilter(() => status.set(''))">All</button>
          <button type="button" class="adm-tab" [class.is-active]="status() === 'COD_PENDING'" (click)="setFilter(() => status.set('COD_PENDING'))">To collect</button>
          <button type="button" class="adm-tab" [class.is-active]="status() === 'COD_COLLECTED'" (click)="setFilter(() => status.set('COD_COLLECTED'))">Collected</button>
        </div>
      </div>

      @if (data.loading() && !data.data()) {
        <app-loader label="Loading payments…" />
      } @else if (data.error()) {
        <app-error-state title="Couldn't load payments" [message]="data.error()!" (retry)="data.reload()" />
      } @else {
        <div class="adm-stats">
          <div class="adm-stat">
            <span class="adm-stat__icon is-success"><i class="bi bi-cash-stack"></i></span>
            <span>
              <span class="adm-stat__label">Collected</span>
              <span class="adm-stat__value">{{ totals().collected | inr }}</span>
              <span class="adm-stat__hint">{{ totals().collectedCount }} payment(s)</span>
            </span>
          </div>
          <div class="adm-stat">
            <span class="adm-stat__icon is-warning"><i class="bi bi-hourglass-split"></i></span>
            <span>
              <span class="adm-stat__label">Due up to today</span>
              <span class="adm-stat__value">{{ totals().overdue | inr }}</span>
              <span class="adm-stat__hint">{{ totals().overdueCount }} payment(s) to follow up</span>
            </span>
          </div>
          <div class="adm-stat">
            <span class="adm-stat__icon is-info"><i class="bi bi-calendar-event"></i></span>
            <span>
              <span class="adm-stat__label">Upcoming</span>
              <span class="adm-stat__value">{{ totals().upcoming | inr }}</span>
              <span class="adm-stat__hint">Meals after today</span>
            </span>
          </div>
        </div>
        <div class="adm-note"><i class="bi bi-info-circle"></i> Online payment isn't offered yet, so every payment here is cash or UPI. Delivered orders are marked collected automatically.</div>

        <div class="table-wrap">
          <table class="table adm-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Due on</th>
                <th>For</th>
                <th class="num">Amount</th>
                <th>Status</th>
                <th><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (r of visible(); track r.kind + r.id) {
                <tr>
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ r.reference }}</strong>
                      <small>{{ r.kind === 'ORDER' ? 'Order' : 'Subscription' }}</small>
                    </div>
                  </td>
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ r.customer }}</strong>
                      @if (r.mobile) {
                        <small>{{ r.mobile }}</small>
                      }
                    </div>
                  </td>
                  <td [class.text-danger]="r.status === 'COD_PENDING' && r.date < today">{{ day(r.date) }}</td>
                  <td class="text-muted">{{ r.detail }}</td>
                  <td class="num">{{ r.amount | inr }}</td>
                  <td><app-status-badge [status]="r.status" /></td>
                  <td>
                    <div class="adm-actions">
                      @if (r.status === 'COD_PENDING') {
                        <button type="button" class="btn btn-light btn-sm" [disabled]="busyId() === r.id" (click)="mark(r, 'COD_COLLECTED')"><i class="bi bi-check2"></i> Collected</button>
                      } @else {
                        <button type="button" class="btn btn-ghost btn-sm" [disabled]="busyId() === r.id" (click)="mark(r, 'COD_PENDING')">Undo</button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr class="adm-empty-row"><td colspan="7">No payments match these filters.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [(page)]="page" [(pageSize)]="pageSize" [sizes]="[20, 50, 100]" />
      }
    </div>
  `,
})
export class AdminPaymentsComponent {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);

  protected readonly presets = RANGE_PRESETS.filter((p) => p.id !== 'tomorrow');
  protected readonly preset = signal<RangePreset>('last30');
  protected readonly custom = signal<DateRange>(rangeFor('last30'));
  protected readonly problem = signal<string | null>(null);
  protected readonly kind = signal<'' | PaymentRow['kind']>('');
  protected readonly status = signal<'' | CodPaymentStatus>('COD_PENDING');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly busyId = signal<string | null>(null);
  protected readonly today = toIsoDate(new Date());

  protected readonly data = new Loadable<PaymentData | null>(null);
  private range: DateRange = rangeFor('last30');

  private readonly rows = computed<PaymentRow[]>(() => {
    const d = this.data.data();
    if (!d) {
      return [];
    }
    const orders: PaymentRow[] = d.orders
      .filter((o) => o.status !== 'CANCELLED' && o.paymentMethod === 'COD')
      .map((o) => ({
        id: o.id,
        kind: 'ORDER',
        reference: o.orderNumber,
        customer: o.customerName,
        mobile: o.customerMobile,
        date: o.scheduledDate,
        detail: `${o.slot.period === 'LUNCH' ? 'Lunch' : 'Dinner'} · ${o.fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup'}`,
        amount: o.total,
        status: o.paymentStatus,
      }));
    const subs: PaymentRow[] = d.subscriptions
      .filter((s) => s.status !== 'CANCELLED' && s.paymentMethod === 'COD' && s.startDate >= this.range.from && s.startDate <= this.range.to)
      .map((s) => ({
        id: s.id,
        kind: 'SUBSCRIPTION',
        reference: s.subscriptionNumber,
        customer: s.customerName,
        date: s.startDate,
        detail: s.planName,
        amount: s.amountPaid,
        status: s.paymentStatus,
      }));
    return [...orders, ...subs].sort((a, b) => b.date.localeCompare(a.date));
  });

  protected readonly totals = computed(() => {
    const rows = this.rows().filter((r) => !this.kind() || r.kind === this.kind());
    const collected = rows.filter((r) => r.status === 'COD_COLLECTED');
    const overdue = rows.filter((r) => r.status === 'COD_PENDING' && r.date <= this.today);
    const upcoming = rows.filter((r) => r.status === 'COD_PENDING' && r.date > this.today);
    const sum = (list: PaymentRow[]) => list.reduce((n, r) => n + r.amount, 0);
    return { collected: sum(collected), collectedCount: collected.length, overdue: sum(overdue), overdueCount: overdue.length, upcoming: sum(upcoming) };
  });

  protected readonly filtered = computed(() => this.rows().filter((r) => (!this.kind() || r.kind === this.kind()) && (!this.status() || r.status === this.status())));
  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()));

  constructor() {
    this.load();
  }

  protected load(): void {
    const range = this.range;
    this.page.set(1);
    this.data.load(() => forkJoin({ orders: this.admin.orders(range), subscriptions: this.admin.subscriptions() }));
  }

  protected choosePreset(preset: RangePreset): void {
    this.preset.set(preset);
    if (preset !== 'custom') {
      this.range = rangeFor(preset);
      this.load();
    } else {
      this.custom.set({ ...this.range });
    }
  }

  protected setCustom(part: keyof DateRange, value: string): void {
    this.custom.update((r) => ({ ...r, [part]: value }));
  }

  protected applyCustom(): void {
    const problem = rangeProblem(this.custom());
    this.problem.set(problem);
    if (!problem) {
      this.range = { ...this.custom() };
      this.load();
    }
  }

  protected setFilter(apply: () => void): void {
    apply();
    this.page.set(1);
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected mark(row: PaymentRow, status: CodPaymentStatus): void {
    this.busyId.set(row.id);
    const done = () => {
      this.busyId.set(null);
      this.toast.success(status === 'COD_COLLECTED' ? 'Marked as collected' : 'Marked as not collected', row.reference);
    };
    const fail = (err: unknown) => {
      this.busyId.set(null);
      this.toast.error('Not updated', toApiError(err).detail);
    };
    if (row.kind === 'ORDER') {
      this.admin.setOrderPayment(row.id, status).subscribe({
        next: (order) => {
          this.data.data.update((d) => (d ? { ...d, orders: d.orders.map((o) => (o.id === order.id ? order : o)) } : d));
          done();
        },
        error: fail,
      });
    } else {
      this.admin.setSubscriptionPayment(row.id, status).subscribe({
        next: (sub) => {
          this.data.data.update((d) => (d ? { ...d, subscriptions: d.subscriptions.map((s) => (s.id === sub.id ? sub : s)) } : d));
          done();
        },
        error: fail,
      });
    }
  }

  protected exportCsv(): void {
    const columns = ['Reference', 'Type', 'Customer', 'Mobile', 'Due on', 'For', 'Amount', 'Status'];
    downloadCsv(
      rangeSlug('payments', this.range),
      columns,
      this.filtered().map((r) => ({
        Reference: r.reference,
        Type: r.kind === 'ORDER' ? 'Order' : 'Subscription',
        Customer: r.customer,
        Mobile: r.mobile ?? '',
        'Due on': r.date,
        For: r.detail,
        Amount: r.amount,
        Status: r.status === 'COD_COLLECTED' ? 'Collected' : 'To collect',
      })),
    );
  }
}
