import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ORDER_STATUS_META } from '../../core/constants';
import { CodPaymentStatus, DeliveryPerson, Order, OrderStatus, PickupLocation } from '../../core/models';
import { AdminService } from '../../core/services/admin.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ToastService } from '../../core/services/toast.service';
import { nextOrderStatuses, toApiError } from '../../core/utils';
import { LoaderComponent } from '../../shared/components/loader.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { InrPipe } from '../../shared/pipes/inr.pipe';
import { dateTimeLabel, dayLabel } from '../admin-shared';

/** One order for the kitchen: details, bill and history, with status, rider and payment actions. */
@Component({
  selector: 'app-order-dialog',
  imports: [FormsModule, ModalComponent, StatusBadgeComponent, LoaderComponent, InrPipe],
  template: `
    <app-modal [open]="!!order()" size="lg" [title]="order() ? 'Order ' + order()!.orderNumber : ''" (closed)="closed.emit()">
      @if (order(); as o) {
        <div class="od">
          <div class="od__top">
            <app-status-badge [status]="o.status" />
            <app-status-badge [status]="o.paymentStatus" />
            <span class="badge badge--muted"><i class="bi" [class.bi-truck]="o.fulfilmentType === 'DELIVERY'" [class.bi-shop]="o.fulfilmentType === 'PICKUP'"></i>{{ o.fulfilmentType === 'DELIVERY' ? 'Delivery' : 'Pickup' }}</span>
            <span class="text-muted text-sm">Placed {{ placed(o) }}</span>
          </div>

          <div class="od__grid">
            <section>
              <h4>Customer</h4>
              <dl class="adm-dl">
                <dt>Name</dt>
                <dd>{{ o.customerName }}</dd>
                <dt>Mobile</dt>
                <dd><a [href]="'tel:' + o.customerMobile">{{ o.customerMobile }}</a> · <a [href]="whatsapp(o)" target="_blank" rel="noopener">WhatsApp</a></dd>
                <dt>Meal</dt>
                <dd>{{ day(o.scheduledDate) }}, {{ o.slot.label }}</dd>
                @if (o.fulfilmentType === 'DELIVERY' && o.deliveryAddress; as a) {
                  <dt>Deliver to</dt>
                  <dd>{{ a.line1 }}{{ a.line2 ? ', ' + a.line2 : '' }}, {{ a.city }} {{ a.pincode }}{{ a.landmark ? ' (' + a.landmark + ')' : '' }}</dd>
                } @else {
                  <dt>Pickup at</dt>
                  <dd>{{ pickupName(o) }}</dd>
                }
                @if (o.notes) {
                  <dt>Notes</dt>
                  <dd class="od__notes">{{ o.notes }}</dd>
                }
              </dl>
            </section>
            <section>
              <h4>Bill</h4>
              <table class="od__bill">
                @for (i of o.items; track i.foodId) {
                  <tr>
                    <td>{{ i.name }} × {{ i.quantity }}</td>
                    <td class="num">{{ i.lineTotal | inr }}</td>
                  </tr>
                }
                <tr class="od__sub">
                  <td>Subtotal</td>
                  <td class="num">{{ o.subtotal | inr }}</td>
                </tr>
                @if (o.discount) {
                  <tr>
                    <td>Discount {{ o.couponCode ? '(' + o.couponCode + ')' : '' }}</td>
                    <td class="num text-accent">−{{ o.discount | inr }}</td>
                  </tr>
                }
                <tr>
                  <td>Delivery</td>
                  <td class="num">{{ o.deliveryCharge ? (o.deliveryCharge | inr) : 'Free' }}</td>
                </tr>
                <tr class="od__total">
                  <td>Total ({{ o.paymentMethod === 'COD' ? 'cash / UPI' : 'online' }})</td>
                  <td class="num">{{ o.total | inr }}</td>
                </tr>
              </table>
            </section>
          </div>

          @if (next().length) {
            <section class="od__actions">
              <h4>Move order</h4>
              <input class="input" [(ngModel)]="note" maxlength="200" placeholder="Note (optional)" aria-label="Note" />
              <p class="text-muted text-sm" style="margin: 0">{{ o.fulfilmentType === 'DELIVERY' ? 'Delivered and Cancelled email' : 'Cancelled emails' }} the customer the order summary, with this note as the {{ o.fulfilmentType === 'DELIVERY' ? 'message or reason' : 'reason' }}.</p>
              <div class="row">
                @for (s of next(); track s) {
                  <button
                    type="button"
                    class="btn btn-sm"
                    [class.btn-primary]="$first && s !== 'CANCELLED'"
                    [class.btn-light]="!$first && s !== 'CANCELLED'"
                    [class.btn-danger]="s === 'CANCELLED'"
                    [disabled]="busy()"
                    (click)="move(o, s)"
                  >
                    <i class="bi {{ meta[s].icon }}"></i> {{ s === 'CANCELLED' ? 'Cancel order' : meta[s].label }}
                  </button>
                }
                @if (busy()) {
                  <app-loader [inline]="true" />
                }
              </div>
            </section>
          }

          <div class="od__grid">
            @if (o.fulfilmentType === 'DELIVERY') {
              <section>
                <h4>Rider</h4>
                @if (next().length) {
                  <select class="select" [ngModel]="o.deliveryPersonId ?? ''" (ngModelChange)="assign(o, $event)" [disabled]="busy()" aria-label="Rider">
                    <option value="">Not assigned</option>
                    @for (r of activeRiders(); track r.id) {
                      <option [value]="r.id">{{ r.name }} · {{ r.mobile }}</option>
                    }
                  </select>
                  @if (!activeRiders().length) {
                    <p class="field-hint mt-2">Add riders under Delivery &amp; Pickup.</p>
                  }
                } @else {
                  <p class="mb-0">{{ riderName(o) || 'Not assigned' }}</p>
                }
              </section>
            }
            <section>
              <h4>Payment</h4>
              <label class="switch">
                <input type="checkbox" [checked]="o.paymentStatus === 'COD_COLLECTED'" [disabled]="busy()" (change)="setPayment(o, $any($event.target).checked ? 'COD_COLLECTED' : 'COD_PENDING')" />
                <span></span>
                {{ o.paymentStatus === 'COD_COLLECTED' ? 'Collected' : 'Not collected yet' }} · {{ o.total | inr }}
              </label>
            </section>
          </div>

          <section>
            <h4>History</h4>
            <ol class="od__history">
              @for (e of o.history; track $index) {
                <li>
                  <app-status-badge [status]="e.status" />
                  <span class="text-sm">{{ when(e.at) }}</span>
                  @if (e.note) {
                    <span class="text-muted text-sm">· {{ e.note }}</span>
                  }
                </li>
              }
            </ol>
          </section>
        </div>
      }
    </app-modal>
  `,
  styles: `
    .od { display: flex; flex-direction: column; gap: 20px; }
    .od__top { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .od__grid { display: grid; gap: 20px; }
    @media (min-width: 768px) { .od__grid { grid-template-columns: 1fr 1fr; } }
    h4 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--mc-muted); margin: 0 0 10px; }
    .od__notes { white-space: pre-line; }
    .od__bill { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    .od__bill td { padding: 4px 0; }
    .od__bill .num { text-align: right; font-variant-numeric: tabular-nums; }
    .od__sub td { border-top: 1px dashed var(--mc-border); padding-top: 8px; }
    .od__total td { border-top: 1px solid var(--mc-border); padding-top: 8px; font-weight: 700; }
    .od__actions { display: flex; flex-direction: column; gap: 10px; padding: 14px; border-radius: var(--mc-radius-md); background: var(--mc-cream); }
    .od__actions h4 { margin: 0; }
    .od__actions .input { min-height: 40px; padding-block: 8px; }
    .od__history { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .od__history li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  `,
})
export class OrderDialogComponent {
  private readonly admin = inject(AdminService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  readonly order = input<Order | null>(null);
  readonly riders = input<DeliveryPerson[]>([]);
  readonly pickupLocations = input<PickupLocation[]>([]);
  /** Emits the order as the API returned it after every change. */
  readonly changed = output<Order>();
  readonly closed = output<void>();

  protected readonly meta = ORDER_STATUS_META;
  protected readonly busy = signal(false);
  protected note = '';
  protected readonly next = computed(() => {
    const o = this.order();
    return o ? nextOrderStatuses(o.fulfilmentType, o.status) : [];
  });
  protected readonly activeRiders = computed(() => {
    const assigned = this.order()?.deliveryPersonId;
    return this.riders().filter((r) => r.active || r.id === assigned);
  });

  protected async move(order: Order, status: OrderStatus): Promise<void> {
    if (status === 'CANCELLED') {
      const ok = await this.confirm.confirm({
        title: `Cancel ${order.orderNumber}?`,
        message: `${order.customerName}'s order will be cancelled and they'll get an email${this.note.trim() ? ' with your note as the reason' : ''}. For a same-day meal, also let them know on WhatsApp or by phone.`,
        confirmText: 'Cancel order',
        cancelText: 'Keep order',
        tone: 'danger',
      });
      if (!ok) {
        return;
      }
    }
    this.run(this.admin.updateOrderStatus(order.id, status, this.note), `Order ${ORDER_STATUS_META[status].label.toLowerCase()}`, () => (this.note = ''));
  }

  protected assign(order: Order, riderId: string): void {
    this.run(this.admin.assignRider(order.id, riderId || null), riderId ? 'Rider assigned' : 'Rider removed');
  }

  protected setPayment(order: Order, status: CodPaymentStatus): void {
    this.run(this.admin.setOrderPayment(order.id, status), status === 'COD_COLLECTED' ? 'Marked as collected' : 'Marked as not collected');
  }

  protected pickupName(order: Order): string {
    return this.pickupLocations().find((p) => p.id === order.pickupLocationId)?.name ?? order.pickupLocationId ?? '—';
  }

  protected riderName(order: Order): string {
    return this.riders().find((r) => r.id === order.deliveryPersonId)?.name ?? '';
  }

  protected whatsapp(order: Order): string {
    return `https://wa.me/91${order.customerMobile}`;
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected placed(order: Order): string {
    return dateTimeLabel(order.createdAt);
  }

  protected when(iso: string): string {
    return dateTimeLabel(iso);
  }

  private run(request: ReturnType<AdminService['order']>, success: string, after?: () => void): void {
    this.busy.set(true);
    request.subscribe({
      next: (order) => {
        this.busy.set(false);
        this.toast.success(success);
        after?.();
        this.changed.emit(order);
      },
      error: (err: unknown) => {
        this.busy.set(false);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }
}
