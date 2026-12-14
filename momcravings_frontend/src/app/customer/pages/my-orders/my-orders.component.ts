import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order, OrderStatus } from '../../../core/models';
import { OrderService } from '../../../core/services/order.service';
import { Loadable, parseIsoDate } from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

type OrderFilter = 'ALL' | 'ACTIVE' | 'DELIVERED' | 'CANCELLED';

const FINISHED: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

@Component({
  selector: 'app-my-orders',
  imports: [RouterLink, PageHeaderComponent, LoaderComponent, EmptyStateComponent, ErrorStateComponent, StatusBadgeComponent, InrPipe],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.scss',
})
export class MyOrdersComponent {
  private readonly orderService = inject(OrderService);

  protected readonly orders = new Loadable<Order[]>([]);
  protected readonly filter = signal<OrderFilter>('ALL');

  protected readonly counts = computed<Record<OrderFilter, number>>(() => {
    const all = this.orders.data();
    return {
      ALL: all.length,
      ACTIVE: all.filter((o) => !FINISHED.includes(o.status)).length,
      DELIVERED: all.filter((o) => o.status === 'DELIVERED').length,
      CANCELLED: all.filter((o) => o.status === 'CANCELLED').length,
    };
  });

  protected readonly filters: { id: OrderFilter; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'ACTIVE', label: 'In progress' },
    { id: 'DELIVERED', label: 'Delivered' },
    { id: 'CANCELLED', label: 'Cancelled' },
  ];

  protected readonly visible = computed(() => {
    const f = this.filter();
    const all = this.orders.data();
    if (f === 'ALL') {
      return all;
    }
    return f === 'ACTIVE' ? all.filter((o) => !FINISHED.includes(o.status)) : all.filter((o) => o.status === f);
  });

  constructor() {
    this.orders.load(() => this.orderService.mine());
  }

  protected itemSummary(order: Order): string {
    const [first, ...rest] = order.items;
    const head = first ? `${first.name} × ${first.quantity}` : '';
    return rest.length ? `${head} + ${rest.length} more` : head;
  }

  protected scheduled(order: Order): string {
    return parseIsoDate(order.scheduledDate).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  protected placedOn(order: Order): string {
    return new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
