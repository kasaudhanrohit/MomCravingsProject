import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ORDER_STATUS_META } from '../../../core/constants';
import { DeliveryPerson, Order, OrderStatus, PickupLocation } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, nextOrderStatuses, toApiError, todayIso } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { MOBILE_PATTERN, applyServerErrors } from '../../../shared/form-errors';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { dayLabel } from '../../admin-shared';
import { OrderDialogComponent } from '../../components/order-dialog.component';

type Tab = 'runs' | 'riders' | 'pickup';

@Component({
  selector: 'app-admin-delivery',
  imports: [FormsModule, ReactiveFormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, StatusBadgeComponent, InrPipe, OrderDialogComponent],
  templateUrl: './delivery.component.html',
})
export class AdminDeliveryComponent {
  private readonly admin = inject(AdminService);
  private readonly settingsService = inject(SettingsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly meta = ORDER_STATUS_META;
  protected readonly tab = signal<Tab>('runs');
  protected readonly date = signal(todayIso());
  protected readonly busyId = signal<string | null>(null);
  protected readonly selected = signal<Order | null>(null);

  protected readonly orders = new Loadable<Order[]>([]);
  protected readonly riders = new Loadable<DeliveryPerson[]>([]);
  protected readonly points = new Loadable<PickupLocation[]>([]);
  protected readonly offered = computed(() => new Set(this.settingsService.settings().pickupLocationIds));

  protected readonly deliveries = computed(() =>
    this.orders
      .data()
      .filter((o) => o.fulfilmentType === 'DELIVERY' && o.status !== 'CANCELLED')
      .sort((a, b) => a.slot.start.localeCompare(b.slot.start) || (a.deliveryAddress?.pincode ?? '').localeCompare(b.deliveryAddress?.pincode ?? '')),
  );
  protected readonly pickups = computed(() => {
    const list = this.orders.data().filter((o) => o.fulfilmentType === 'PICKUP' && o.status !== 'CANCELLED');
    return this.points
      .data()
      .map((point) => ({ point, orders: list.filter((o) => o.pickupLocationId === point.id).sort((a, b) => a.slot.start.localeCompare(b.slot.start)) }))
      .filter((g) => g.orders.length);
  });
  protected readonly unassigned = computed(() => this.deliveries().filter((o) => !o.deliveryPersonId && o.status !== 'DELIVERED').length);
  protected readonly activeRiders = computed(() => this.riders.data().filter((r) => r.active));
  protected readonly riderLoad = computed(() =>
    this.deliveries().reduce<Record<string, number>>((acc, o) => (o.deliveryPersonId ? { ...acc, [o.deliveryPersonId]: (acc[o.deliveryPersonId] ?? 0) + 1 } : acc), {}),
  );

  // ---- Forms
  protected readonly riderFormOpen = signal(false);
  protected readonly editingRider = signal<DeliveryPerson | null>(null);
  protected readonly riderForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(120)]],
    mobile: ['', [Validators.required, Validators.pattern(MOBILE_PATTERN)]],
    vehicle: ['', Validators.maxLength(60)],
    active: [true],
  });
  protected readonly pointFormOpen = signal(false);
  protected readonly editingPoint = signal<PickupLocation | null>(null);
  protected readonly pointForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    address: ['', [Validators.required, Validators.maxLength(500)]],
    timings: ['', [Validators.required, Validators.maxLength(200)]],
    mapUrl: ['', [Validators.maxLength(500), Validators.pattern(/^(https:\/\/.*)?$/)]],
    offered: [true],
  });
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  constructor() {
    this.loadOrders();
    this.riders.load(() => this.admin.riders());
    this.points.load(() => this.admin.pickupLocations());
  }

  protected loadOrders(): void {
    const day = this.date();
    this.orders.load(() => this.admin.orders({ from: day, to: day }));
  }

  protected setDate(date: string): void {
    if (date) {
      this.date.set(date);
      this.loadOrders();
    }
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected riderName(id: string | undefined): string {
    return this.riders.data().find((r) => r.id === id)?.name ?? '';
  }

  /** The next step along the flow, if it isn't a cancellation. */
  protected nextStep(order: Order): OrderStatus | null {
    const next = nextOrderStatuses(order.fulfilmentType, order.status)[0];
    return next && next !== 'CANCELLED' ? next : null;
  }

  protected advance(order: Order): void {
    const next = this.nextStep(order);
    if (next) {
      this.runOrder(order, this.admin.updateOrderStatus(order.id, next), `${order.orderNumber}: ${ORDER_STATUS_META[next].label}`);
    }
  }

  protected assign(order: Order, riderId: string): void {
    this.runOrder(order, this.admin.assignRider(order.id, riderId || null), riderId ? `Assigned to ${this.riderName(riderId)}` : 'Rider removed');
  }

  protected changed(order: Order): void {
    this.orders.data.update((list) => list.map((o) => (o.id === order.id ? order : o)));
    this.selected.set(order);
  }

  private runOrder(order: Order, request: ReturnType<AdminService['order']>, success: string): void {
    this.busyId.set(order.id);
    request.subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.orders.data.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
        this.toast.success(success);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  // ---- Riders

  protected openRider(rider: DeliveryPerson | null): void {
    this.editingRider.set(rider);
    this.formError.set(null);
    this.riderForm.reset({ name: rider?.name ?? '', mobile: rider?.mobile ?? '', vehicle: rider?.vehicle ?? '', active: rider?.active ?? true });
    this.riderFormOpen.set(true);
  }

  protected saveRider(): void {
    if (this.riderForm.invalid) {
      this.riderForm.markAllAsTouched();
      return;
    }
    const editing = this.editingRider();
    this.saving.set(true);
    this.admin.saveRider(editing?.id ?? null, this.riderForm.getRawValue()).subscribe({
      next: (rider) => {
        this.saving.set(false);
        this.riderFormOpen.set(false);
        this.riders.data.update((list) => (editing ? list.map((r) => (r.id === rider.id ? rider : r)) : [...list, rider]).sort((a, b) => a.name.localeCompare(b.name)));
        this.toast.success(editing ? 'Rider updated' : 'Rider added', rider.name);
      },
      error: (err: unknown) => this.formFailed(err, this.riderForm),
    });
  }

  protected async removeRider(rider: DeliveryPerson): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Remove ${rider.name}?`,
      message: 'Only riders without open orders can be removed. To keep their history, mark them inactive instead.',
      confirmText: 'Remove',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.admin.deleteRider(rider.id).subscribe({
      next: () => {
        this.riders.data.update((list) => list.filter((r) => r.id !== rider.id));
        this.toast.success('Rider removed', rider.name);
      },
      error: (err: unknown) => this.toast.error('Not removed', toApiError(err).detail),
    });
  }

  // ---- Pickup points

  protected openPoint(point: PickupLocation | null): void {
    this.editingPoint.set(point);
    this.formError.set(null);
    this.pointForm.reset({
      name: point?.name ?? '',
      address: point?.address ?? '',
      timings: point?.timings ?? '',
      mapUrl: point?.mapUrl ?? '',
      offered: point ? this.offered().has(point.id) : true,
    });
    this.pointFormOpen.set(true);
  }

  protected savePoint(): void {
    if (this.pointForm.invalid) {
      this.pointForm.markAllAsTouched();
      return;
    }
    const { offered, ...request } = this.pointForm.getRawValue();
    const editing = this.editingPoint();
    this.saving.set(true);
    this.admin.savePickupLocation(editing?.id ?? null, { ...request, mapUrl: request.mapUrl.trim() || undefined }).subscribe({
      next: (point) => {
        this.saving.set(false);
        this.pointFormOpen.set(false);
        this.points.data.update((list) => (editing ? list.map((p) => (p.id === point.id ? point : p)) : [...list, point]).sort((a, b) => a.name.localeCompare(b.name)));
        this.toast.success(editing ? 'Pickup point updated' : 'Pickup point added', point.name);
        if (offered !== this.offered().has(point.id)) {
          this.setOffered(point, offered);
        }
      },
      error: (err: unknown) => this.formFailed(err, this.pointForm),
    });
  }

  /** Customers only see the points listed in the business settings. */
  protected setOffered(point: PickupLocation, offered: boolean): void {
    const settings = this.settingsService.settings();
    const ids = offered ? [...settings.pickupLocationIds, point.id] : settings.pickupLocationIds.filter((id) => id !== point.id);
    this.busyId.set(point.id);
    this.settingsService.update({ ...settings, pickupLocationIds: ids }).subscribe({
      next: () => {
        this.busyId.set(null);
        this.toast.success(offered ? `${point.name} offered at checkout` : `${point.name} hidden from checkout`);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  protected async removePoint(point: PickupLocation): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${point.name}?`,
      message: "A pickup point that orders have used can't be deleted; switch it off instead.",
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.admin.deletePickupLocation(point.id).subscribe({
      next: () => {
        this.points.data.update((list) => list.filter((p) => p.id !== point.id));
        this.settingsService.load().subscribe();
        this.toast.success('Pickup point deleted', point.name);
      },
      error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
    });
  }

  private formFailed(err: unknown, form: typeof this.riderForm | typeof this.pointForm): void {
    this.saving.set(false);
    const error = toApiError(err);
    if (!applyServerErrors(form, error)) {
      this.formError.set(error.detail);
    }
  }
}
