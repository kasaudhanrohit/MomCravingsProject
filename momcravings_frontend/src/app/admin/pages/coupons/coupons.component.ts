import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Coupon, CouponUpsertRequest, DiscountType } from '../../../core/models';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CouponService } from '../../../core/services/coupon.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, addDays, toApiError, toIsoDate, todayIso } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { applyServerErrors } from '../../../shared/form-errors';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { dayLabel } from '../../admin-shared';

@Component({
  selector: 'app-admin-coupons',
  imports: [ReactiveFormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, InrPipe],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Coupons &amp; offers</h2>
          <p>Active coupons that haven't expired are shown to customers as offers and can be applied at checkout.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" (click)="openForm(null)"><i class="bi bi-plus-lg"></i> Add coupon</button>
      </div>

      @if (coupons.loading() && !coupons.data().length) {
        <app-loader label="Loading coupons…" />
      } @else if (coupons.error()) {
        <app-error-state title="Couldn't load coupons" [message]="coupons.error()!" (retry)="coupons.reload()" />
      } @else {
        <div class="table-wrap">
          <table class="table adm-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Discount</th>
                <th class="num">Min. order</th>
                <th>Valid until</th>
                <th>Live</th>
                <th><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (c of coupons.data(); track c.id) {
                <tr [class.is-muted]="!c.active || expired(c)">
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ c.code }}</strong>
                      <small>{{ c.description }}</small>
                    </div>
                  </td>
                  <td>{{ discountLabel(c) }}</td>
                  <td class="num">{{ c.minOrderValue | inr }}</td>
                  <td>
                    {{ day(c.expiryDate) }}
                    @if (expired(c)) {
                      <span class="badge badge--danger">Expired</span>
                    }
                  </td>
                  <td>
                    <label class="switch">
                      <input type="checkbox" [checked]="c.active" [disabled]="busyId() === c.id" (change)="toggle(c)" [attr.aria-label]="'Active: ' + c.code" />
                      <span></span>
                    </label>
                  </td>
                  <td>
                    <div class="adm-actions">
                      <button type="button" class="btn btn-ghost btn-icon" (click)="openForm(c)" [attr.aria-label]="'Edit ' + c.code"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-ghost btn-icon text-danger" (click)="remove(c)" [attr.aria-label]="'Delete ' + c.code"><i class="bi bi-trash"></i></button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr class="adm-empty-row"><td colspan="6">No coupons yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit ' + editing()!.code : 'Add a coupon'" [closeOnBackdrop]="false" (closed)="formOpen.set(false)">
      <form id="coupon-form" [formGroup]="form" (ngSubmit)="save()" novalidate class="form-grid">
        @if (formError()) {
          <div class="span-2 adm-note"><i class="bi bi-exclamation-circle"></i> {{ formError() }}</div>
        }
        <div class="field">
          <label class="label" for="cp-code">Code <span class="req">*</span></label>
          <input id="cp-code" class="input" formControlName="code" maxlength="30" style="text-transform: uppercase" />
          @if (form.controls.code.touched && form.controls.code.invalid) {
            <span class="field-error">{{ form.controls.code.hasError('server') ? 'This code already exists.' : '3 to 30 letters, digits, - or _.' }}</span>
          }
        </div>
        <div class="field">
          <label class="label" for="cp-expiry">Valid until <span class="req">*</span></label>
          <input id="cp-expiry" class="input" type="date" formControlName="expiryDate" />
          @if (form.controls.expiryDate.touched && form.controls.expiryDate.invalid) {
            <span class="field-error">Choose a date.</span>
          }
        </div>
        <div class="field span-2">
          <label class="label" for="cp-desc">Description</label>
          <input id="cp-desc" class="input" formControlName="description" maxlength="300" placeholder="Flat ₹50 off on your first order" />
        </div>
        <div class="field">
          <label class="label" for="cp-type">Discount type</label>
          <select id="cp-type" class="select" formControlName="discountType">
            <option value="FLAT">Flat amount (₹)</option>
            <option value="PERCENT">Percentage (%)</option>
          </select>
        </div>
        <div class="field">
          <label class="label" for="cp-value">{{ form.controls.discountType.value === 'PERCENT' ? 'Percent off' : 'Amount off (₹)' }} <span class="req">*</span></label>
          <input id="cp-value" class="input" type="number" min="1" formControlName="value" />
          @if (form.controls.value.touched && form.controls.value.invalid) {
            <span class="field-error">{{ form.controls.discountType.value === 'PERCENT' ? 'Enter 1 to 100.' : 'Enter a positive amount.' }}</span>
          }
        </div>
        @if (form.controls.discountType.value === 'PERCENT') {
          <div class="field">
            <label class="label" for="cp-max">Maximum discount (₹)</label>
            <input id="cp-max" class="input" type="number" min="1" formControlName="maxDiscount" />
            <span class="field-hint">Optional cap.</span>
          </div>
        }
        <div class="field">
          <label class="label" for="cp-min">Minimum order (₹)</label>
          <input id="cp-min" class="input" type="number" min="0" formControlName="minOrderValue" />
        </div>
        <label class="switch span-2"><input type="checkbox" formControlName="active" /><span></span> Active</label>
      </form>
      <div modal-footer>
        <button type="button" class="btn btn-ghost" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="coupon-form" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
      </div>
    </app-modal>
  `,
})
export class AdminCouponsComponent {
  private readonly couponService = inject(CouponService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly coupons = new Loadable<Coupon[]>([]);
  protected readonly busyId = signal<string | null>(null);
  protected readonly editing = signal<Coupon | null>(null);
  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  private readonly today = todayIso();

  protected readonly form = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{3,30}$/)]],
    description: ['', Validators.maxLength(300)],
    discountType: ['FLAT' as DiscountType],
    value: [50, [Validators.required, Validators.min(1), Validators.max(100000)]],
    maxDiscount: [null as number | null, Validators.min(1)],
    minOrderValue: [0, [Validators.min(0), Validators.max(100000)]],
    expiryDate: ['', Validators.required],
    active: [true],
  });

  constructor() {
    this.coupons.load(() => this.couponService.list());
  }

  protected expired(c: Coupon): boolean {
    return c.expiryDate < this.today;
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected discountLabel(c: Coupon): string {
    if (c.discountType === 'FLAT') {
      return `₹${c.value} off`;
    }
    return c.maxDiscount ? `${c.value}% off, up to ₹${c.maxDiscount}` : `${c.value}% off`;
  }

  protected openForm(coupon: Coupon | null): void {
    this.editing.set(coupon);
    this.formError.set(null);
    this.form.reset({
      code: coupon?.code ?? '',
      description: coupon?.description ?? '',
      discountType: coupon?.discountType ?? 'FLAT',
      value: coupon?.value ?? 50,
      maxDiscount: coupon?.maxDiscount ?? null,
      minOrderValue: coupon?.minOrderValue ?? 0,
      expiryDate: coupon?.expiryDate ?? toIsoDate(addDays(new Date(), 30)),
      active: coupon?.active ?? true,
    });
    this.formOpen.set(true);
  }

  protected toggle(coupon: Coupon): void {
    const { id, ...rest } = coupon;
    this.busyId.set(id);
    this.couponService.update(id, { ...rest, active: !coupon.active }).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.coupons.data.update((list) => list.map((c) => (c.id === id ? updated : c)));
        this.toast.success(updated.active ? `${updated.code} is live` : `${updated.code} switched off`);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  protected save(): void {
    const v = this.form.getRawValue();
    if (v.discountType === 'PERCENT' && Number(v.value) > 100) {
      this.form.controls.value.setErrors({ max: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const request: CouponUpsertRequest = {
      code: v.code.trim().toUpperCase(),
      description: v.description.trim(),
      discountType: v.discountType,
      value: Number(v.value),
      maxDiscount: v.discountType === 'PERCENT' && v.maxDiscount ? Number(v.maxDiscount) : undefined,
      minOrderValue: Number(v.minOrderValue) || 0,
      expiryDate: v.expiryDate,
      active: v.active,
    };
    const editing = this.editing();
    this.saving.set(true);
    (editing ? this.couponService.update(editing.id, request) : this.couponService.create(request)).subscribe({
      next: (coupon) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.coupons.data.update((list) =>
          (editing ? list.map((c) => (c.id === coupon.id ? coupon : c)) : [...list, coupon]).sort((a, b) => a.code.localeCompare(b.code)),
        );
        this.toast.success(editing ? 'Coupon updated' : 'Coupon added', coupon.code);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const error = toApiError(err);
        if (!applyServerErrors(this.form, error)) {
          this.formError.set(error.detail);
        }
      },
    });
  }

  protected async remove(coupon: Coupon): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${coupon.code}?`,
      message: 'Customers will no longer be able to use it. Past orders keep their discount.',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.couponService.delete(coupon.id).subscribe({
      next: () => {
        this.coupons.data.update((list) => list.filter((c) => c.id !== coupon.id));
        this.toast.success('Coupon deleted', coupon.code);
      },
      error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
    });
  }
}
