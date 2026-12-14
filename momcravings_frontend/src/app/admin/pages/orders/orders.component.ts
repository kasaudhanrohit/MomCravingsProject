import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ORDER_STATUS_META } from '../../../core/constants';
import { DeliveryPerson, Order, OrderStatus, PickupLocation } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { Loadable, addDays, downloadCsv, toIsoDate } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { DateRange, MAX_RANGE_DAYS, RANGE_PRESETS, RangePreset, dateTimeLabel, dayLabel, rangeFor, rangeProblem, rangeSlug } from '../../admin-shared';
import { OrderDialogComponent } from '../../components/order-dialog.component';

type StatusFilter = 'ALL' | 'OPEN' | OrderStatus;

const OPEN: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'];

@Component({
  selector: 'app-admin-orders',
  imports: [FormsModule, LoaderComponent, ErrorStateComponent, StatusBadgeComponent, PaginationComponent, InrPipe, OrderDialogComponent],
  templateUrl: './orders.component.html',
})
export class AdminOrdersComponent {
  private readonly admin = inject(AdminService);
  private readonly route = inject(ActivatedRoute);

  protected readonly presets = RANGE_PRESETS;
  protected readonly preset = signal<RangePreset>('today');
  protected readonly custom = signal<DateRange>(rangeFor('today'));
  protected readonly problem = signal<string | null>(null);
  protected readonly search = signal(this.route.snapshot.queryParamMap.get('search') ?? '');
  protected readonly status = signal<StatusFilter>('ALL');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);

  protected readonly orders = new Loadable<Order[]>([]);
  protected readonly riders = signal<DeliveryPerson[]>([]);
  protected readonly pickupLocations = signal<PickupLocation[]>([]);
  protected readonly selected = signal<Order | null>(null);
  private range: DateRange = rangeFor('today');

  protected readonly tabs: { id: StatusFilter; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'OPEN', label: 'Open' },
    { id: 'PENDING', label: 'Pending' },
    { id: 'CONFIRMED', label: 'Confirmed' },
    { id: 'PREPARING', label: 'Preparing' },
    { id: 'OUT_FOR_DELIVERY', label: 'Out for delivery' },
    { id: 'READY_FOR_PICKUP', label: 'Ready for pickup' },
    { id: 'DELIVERED', label: 'Delivered' },
    { id: 'CANCELLED', label: 'Cancelled' },
  ];

  private readonly searched = computed(() => {
    const term = this.search().trim().toLowerCase();
    return term
      ? this.orders.data().filter((o) => o.orderNumber.toLowerCase().includes(term) || o.customerName.toLowerCase().includes(term) || o.customerMobile.includes(term))
      : this.orders.data();
  });

  protected readonly counts = computed(() => {
    const counts: Record<string, number> = { ALL: this.searched().length, OPEN: 0 };
    for (const o of this.searched()) {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
      if (OPEN.includes(o.status)) {
        counts['OPEN']++;
      }
    }
    return counts;
  });

  protected readonly filtered = computed(() => {
    const s = this.status();
    return this.searched().filter((o) => s === 'ALL' || (s === 'OPEN' ? OPEN.includes(o.status) : o.status === s));
  });

  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()));
  protected readonly revenue = computed(() => this.filtered().filter((o) => o.status !== 'CANCELLED').reduce((n, o) => n + o.total, 0));

  constructor() {
    // ?search= (from the customer list): the longest range the API allows, including the coming week's pre-orders.
    if (this.search()) {
      this.range = { from: toIsoDate(addDays(new Date(), 7 - MAX_RANGE_DAYS)), to: toIsoDate(addDays(new Date(), 7)) };
      this.preset.set('custom');
      this.custom.set({ ...this.range });
    }
    this.load();
    forkJoin([this.admin.riders(), this.admin.pickupLocations()]).subscribe({
      next: ([riders, points]) => {
        this.riders.set(riders);
        this.pickupLocations.set(points);
      },
      error: () => undefined,
    });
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

  protected applyCustom(): void {
    const problem = rangeProblem(this.custom());
    this.problem.set(problem);
    if (!problem) {
      this.range = { ...this.custom() };
      this.load();
    }
  }

  protected setCustom(part: keyof DateRange, value: string): void {
    this.custom.update((r) => ({ ...r, [part]: value }));
  }

  protected load(): void {
    this.page.set(1);
    const range = this.range;
    this.orders.load(() => this.admin.orders(range));
  }

  protected setStatus(status: StatusFilter): void {
    this.status.set(status);
    this.page.set(1);
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  /** Keeps the list in step with changes made in the dialog. */
  protected changed(order: Order): void {
    this.orders.data.update((list) => list.map((o) => (o.id === order.id ? order : o)));
    this.selected.set(order);
  }

  protected rangeLabel(): string {
    return this.range.from === this.range.to ? dayLabel(this.range.from) : `${dayLabel(this.range.from)} – ${dayLabel(this.range.to)}`;
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected dishCount(order: Order): number {
    return order.items.reduce((n, i) => n + i.quantity, 0);
  }

  protected riderName(order: Order): string {
    return this.riders().find((r) => r.id === order.deliveryPersonId)?.name ?? '';
  }

  protected pickupName(order: Order): string {
    return this.pickupLocations().find((p) => p.id === order.pickupLocationId)?.name ?? 'Pickup';
  }

  protected exportCsv(): void {
    const columns = ['Order', 'Placed', 'Meal date', 'Slot', 'Customer', 'Mobile', 'Type', 'Items', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Payment', 'Status'];
    const rows = this.filtered().map((o) => ({
      Order: o.orderNumber,
      Placed: dateTimeLabel(o.createdAt),
      'Meal date': o.scheduledDate,
      Slot: o.slot.label,
      Customer: o.customerName,
      Mobile: o.customerMobile,
      Type: o.fulfilmentType === 'DELIVERY' ? 'Delivery' : `Pickup – ${this.pickupName(o)}`,
      Items: o.items.map((i) => `${i.name} x ${i.quantity}`).join('; '),
      Subtotal: o.subtotal,
      Discount: o.discount,
      Delivery: o.deliveryCharge,
      Total: o.total,
      Payment: o.paymentStatus === 'COD_COLLECTED' ? 'Collected' : 'Due',
      Status: ORDER_STATUS_META[o.status].label,
    }));
    downloadCsv(rangeSlug('orders', this.range), columns, rows);
  }
}
