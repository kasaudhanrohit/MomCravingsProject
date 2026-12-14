import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AccountStatus, CustomerSummary } from '../../../core/models';
import { AdminService } from '../../../core/services/admin.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, downloadCsv, toApiError } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { dateTimeLabel } from '../../admin-shared';

type Sort = 'newest' | 'spent' | 'orders' | 'name';

@Component({
  selector: 'app-admin-customers',
  imports: [FormsModule, RouterLink, LoaderComponent, ErrorStateComponent, PaginationComponent, StatusBadgeComponent, InrPipe],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Customers</h2>
          <p>{{ customers.data().length }} customers · {{ blocked() }} blocked. A blocked customer can't sign in or order.</p>
        </div>
        <div class="adm-head__actions">
          <button type="button" class="btn btn-light btn-sm" (click)="customers.reload()" [disabled]="customers.loading()"><i class="bi bi-arrow-clockwise"></i> Refresh</button>
          <button type="button" class="btn btn-light btn-sm" (click)="exportCsv()" [disabled]="!filtered().length"><i class="bi bi-download"></i> Export CSV</button>
        </div>
      </div>

      <div class="adm-toolbar">
        <label class="input-icon">
          <i class="bi bi-search"></i>
          <span class="visually-hidden">Search customers</span>
          <input class="input" type="search" placeholder="Name, email or mobile" [ngModel]="search()" (ngModelChange)="setFilter(() => search.set($event))" />
        </label>
        <select class="select" [ngModel]="status()" (ngModelChange)="setFilter(() => status.set($event))" aria-label="Status">
          <option value="">All accounts</option>
          <option value="ACTIVE">Active</option>
          <option value="BLOCKED">Blocked</option>
        </select>
        <select class="select" [ngModel]="sort()" (ngModelChange)="setFilter(() => sort.set($event))" aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="spent">Top spenders</option>
          <option value="orders">Most orders</option>
          <option value="name">Name (A–Z)</option>
        </select>
      </div>

      @if (customers.loading() && !customers.data().length) {
        <app-loader label="Loading customers…" />
      } @else if (customers.error()) {
        <app-error-state title="Couldn't load customers" [message]="customers.error()!" (retry)="customers.reload()" />
      } @else {
        <div class="table-wrap">
          <table class="table adm-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Mobile</th>
                <th>Joined</th>
                <th class="num">Orders</th>
                <th class="num">Spent</th>
                <th class="num">Plans</th>
                <th>Last order</th>
                <th>Status</th>
                <th><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (c of visible(); track c.user.id) {
                <tr [class.is-muted]="c.user.status === 'BLOCKED'">
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ c.user.fullName }}</strong>
                      <small><a [href]="'mailto:' + c.user.email">{{ c.user.email }}</a></small>
                    </div>
                  </td>
                  <td><a [href]="'tel:' + c.user.mobile">{{ c.user.mobile }}</a></td>
                  <td class="text-muted">{{ joined(c) }}</td>
                  <td class="num">{{ c.orders }}</td>
                  <td class="num">{{ c.spent | inr }}</td>
                  <td class="num">{{ c.liveSubscriptions }}</td>
                  <td class="text-muted">{{ c.lastOrderAt ? when(c.lastOrderAt) : '—' }}</td>
                  <td><app-status-badge [status]="c.user.status" /></td>
                  <td>
                    <div class="adm-actions">
                      @if (c.orders) {
                        <a class="btn btn-ghost btn-icon" routerLink="/admin/orders" [queryParams]="{ search: c.user.mobile }" [attr.aria-label]="'Orders of ' + c.user.fullName" title="Orders"><i class="bi bi-receipt"></i></a>
                      }
                      @if (c.user.status === 'ACTIVE') {
                        <button type="button" class="btn btn-ghost btn-icon text-danger" [disabled]="busyId() === c.user.id" (click)="setStatus(c, 'BLOCKED')" [attr.aria-label]="'Block ' + c.user.fullName" title="Block"><i class="bi bi-slash-circle"></i></button>
                      } @else {
                        <button type="button" class="btn btn-ghost btn-icon" [disabled]="busyId() === c.user.id" (click)="setStatus(c, 'ACTIVE')" [attr.aria-label]="'Unblock ' + c.user.fullName" title="Unblock"><i class="bi bi-unlock"></i></button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr class="adm-empty-row"><td colspan="9">No customers match these filters.</td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [(page)]="page" [(pageSize)]="pageSize" [sizes]="[20, 50, 100]" />
      }
    </div>
  `,
})
export class AdminCustomersComponent {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly customers = new Loadable<CustomerSummary[]>([]);
  protected readonly search = signal('');
  protected readonly status = signal<AccountStatus | ''>('');
  protected readonly sort = signal<Sort>('newest');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly busyId = signal<string | null>(null);

  protected readonly blocked = computed(() => this.customers.data().filter((c) => c.user.status === 'BLOCKED').length);
  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const list = this.customers
      .data()
      .filter((c) => !this.status() || c.user.status === this.status())
      .filter((c) => !term || c.user.fullName.toLowerCase().includes(term) || c.user.email.includes(term) || c.user.mobile.includes(term));
    const by: Record<Sort, (a: CustomerSummary, b: CustomerSummary) => number> = {
      newest: (a, b) => b.user.createdAt.localeCompare(a.user.createdAt),
      spent: (a, b) => b.spent - a.spent,
      orders: (a, b) => b.orders - a.orders,
      name: (a, b) => a.user.fullName.localeCompare(b.user.fullName),
    };
    return [...list].sort(by[this.sort()]);
  });
  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()));

  constructor() {
    this.customers.load(() => this.admin.customers());
  }

  protected setFilter(apply: () => void): void {
    apply();
    this.page.set(1);
  }

  protected joined(c: CustomerSummary): string {
    return new Date(c.user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  protected when(iso: string): string {
    return dateTimeLabel(iso);
  }

  protected async setStatus(customer: CustomerSummary, status: AccountStatus): Promise<void> {
    const block = status === 'BLOCKED';
    const ok = await this.confirm.confirm({
      title: `${block ? 'Block' : 'Unblock'} ${customer.user.fullName}?`,
      message: block
        ? "They are signed out and can't sign in, order or subscribe. Their existing orders and subscriptions aren't changed."
        : 'They can sign in and order again.',
      confirmText: block ? 'Block' : 'Unblock',
      tone: block ? 'danger' : 'primary',
    });
    if (!ok) {
      return;
    }
    this.busyId.set(customer.user.id);
    this.admin.setCustomerStatus(customer.user.id, status).subscribe({
      next: (user) => {
        this.busyId.set(null);
        this.customers.data.update((list) => list.map((c) => (c.user.id === user.id ? { ...c, user } : c)));
        this.toast.success(block ? 'Customer blocked' : 'Customer unblocked', user.fullName);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  protected exportCsv(): void {
    const columns = ['Name', 'Email', 'Mobile', 'Joined', 'Orders', 'Spent', 'Live subscriptions', 'Last order', 'Status'];
    downloadCsv(
      'customers',
      columns,
      this.filtered().map((c) => ({
        Name: c.user.fullName,
        Email: c.user.email,
        Mobile: c.user.mobile,
        Joined: c.user.createdAt.slice(0, 10),
        Orders: c.orders,
        Spent: c.spent,
        'Live subscriptions': c.liveSubscriptions,
        'Last order': c.lastOrderAt ? dateTimeLabel(c.lastOrderAt) : '',
        Status: c.user.status,
      })),
    );
  }
}
