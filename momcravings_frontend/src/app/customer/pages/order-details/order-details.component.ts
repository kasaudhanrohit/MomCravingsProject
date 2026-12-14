import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ORDER_STATUS_META } from '../../../core/constants';
import { Order, OrderStatus, PickupLocation } from '../../../core/models';
import { CartService } from '../../../core/services/cart.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { FoodService } from '../../../core/services/food.service';
import { OrderService } from '../../../core/services/order.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, canCancelOrder, parseIsoDate, toApiError } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

interface Step {
  status: OrderStatus;
  label: string;
  icon: string;
  state: 'done' | 'current' | 'todo';
}

const DELIVERY_STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
const PICKUP_STEPS: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'];

@Component({
  selector: 'app-order-details',
  imports: [RouterLink, PageHeaderComponent, LoaderComponent, ErrorStateComponent, StatusBadgeComponent, InrPipe],
  templateUrl: './order-details.component.html',
  styleUrl: './order-details.component.scss',
})
export class OrderDetailsComponent {
  /** Route parameter (withComponentInputBinding). */
  readonly id = input.required<string>();

  private readonly orderService = inject(OrderService);
  private readonly foods = inject(FoodService);
  private readonly cart = inject(CartService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly settings = inject(SettingsService);

  protected readonly order = new Loadable<Order | null>(null);
  protected readonly pickupLocations = new Loadable<PickupLocation[]>([]);
  protected readonly cancelling = signal(false);
  protected readonly reordering = signal(false);
  /** Re-read every minute so the cancel button disappears when the cut-off passes. */
  private readonly now = signal(new Date());

  protected readonly pickup = computed(() => {
    const id = this.order.data()?.pickupLocationId;
    return id ? (this.pickupLocations.data().find((l) => l.id === id) ?? null) : null;
  });

  protected readonly canCancel = computed(() => {
    const o = this.order.data();
    return !!o && canCancelOrder(this.settings.settings(), o, this.now());
  });

  protected readonly steps = computed<Step[]>(() => {
    const o = this.order.data();
    if (!o || o.status === 'CANCELLED') {
      return [];
    }
    const flow = o.fulfilmentType === 'PICKUP' ? PICKUP_STEPS : DELIVERY_STEPS;
    const at = flow.indexOf(o.status);
    return flow.map((status, i) => ({
      status,
      label: status === 'DELIVERED' && o.fulfilmentType === 'PICKUP' ? 'Picked up' : ORDER_STATUS_META[status].label,
      icon: ORDER_STATUS_META[status].icon,
      state: i < at || o.status === 'DELIVERED' ? 'done' : i === at ? 'current' : 'todo',
    }));
  });

  /** Newest first. */
  protected readonly history = computed(() => [...(this.order.data()?.history ?? [])].reverse());

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.order.load(() => this.orderService.get(id)));
    });
    // Pickup point names, only needed for pickup orders; requested once (a failure just shows a generic label).
    let pickupRequested = false;
    effect(() => {
      if (this.order.data()?.fulfilmentType === 'PICKUP' && !pickupRequested) {
        pickupRequested = true;
        untracked(() => this.pickupLocations.load(() => this.settings.pickupLocations()));
      }
    });
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.now.set(new Date()), 60_000);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }
  }

  protected longDate(iso: string): string {
    return parseIsoDate(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  protected dateTime(iso: string): string {
    return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }

  protected statusLabel(status: OrderStatus): string {
    return ORDER_STATUS_META[status].label;
  }

  async cancel(): Promise<void> {
    const o = this.order.data();
    if (!o || this.cancelling()) {
      return;
    }
    const ok = await this.confirm.confirm({
      title: 'Cancel this order?',
      message: `Order ${o.orderNumber} for ${this.longDate(o.scheduledDate)} will be cancelled. This can't be undone.`,
      confirmText: 'Cancel order',
      cancelText: 'Keep order',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.cancelling.set(true);
    this.orderService
      .cancel(o.id)
      .pipe(finalize(() => this.cancelling.set(false)))
      .subscribe({
        next: (updated) => {
          this.order.data.set(updated);
          this.toast.success('Order cancelled', `${updated.orderNumber} has been cancelled.`);
        },
        error: (err: unknown) => {
          this.toast.error("Couldn't cancel", toApiError(err).detail);
          // The status may have moved on (e.g. the kitchen confirmed it): show the latest.
          this.order.reload();
        },
      });
  }

  /** Puts the order's dishes back in the cart at today's prices; sold-out dishes are left out. */
  reorder(): void {
    const o = this.order.data();
    if (!o || this.reordering()) {
      return;
    }
    this.reordering.set(true);
    this.foods
      .getByIds(o.items.map((i) => i.foodId))
      .pipe(finalize(() => this.reordering.set(false)))
      .subscribe({
        next: (foods) => {
          const available = new Map(foods.filter((f) => f.available).map((f) => [f.id, f]));
          const missing = o.items.filter((i) => !available.has(i.foodId)).map((i) => i.name);
          for (const item of o.items) {
            const food = available.get(item.foodId);
            if (food) {
              this.cart.add(food, item.quantity);
            }
          }
          if (missing.length === o.items.length) {
            this.toast.warning('Not available right now', 'None of these dishes can be ordered today.');
            return;
          }
          if (missing.length) {
            this.toast.warning('Some dishes were left out', `${missing.join(', ')} ${missing.length > 1 ? 'are' : 'is'} not available right now.`);
          } else {
            this.toast.success('Added to cart', 'Prices are today\'s prices.');
          }
          void this.router.navigateByUrl('/cart');
        },
        error: (err: unknown) => this.toast.error("Couldn't add to cart", toApiError(err).detail),
      });
  }
}
