import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CartItem, Coupon } from '../../../core/models';
import { CartService, MAX_QTY_PER_ITEM } from '../../../core/services/cart.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CouponService } from '../../../core/services/coupon.service';
import { FoodService } from '../../../core/services/food.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, toApiError } from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector.component';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, ReactiveFormsModule, PageHeaderComponent, EmptyStateComponent, LoaderComponent, QuantitySelectorComponent, ImgFallbackDirective, InrPipe],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.scss',
})
export class CartComponent {
  protected readonly cart = inject(CartService);
  protected readonly settings = inject(SettingsService);
  private readonly couponService = inject(CouponService);
  private readonly foods = inject(FoodService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly maxQty = MAX_QTY_PER_ITEM;
  protected readonly offers = new Loadable<Coupon[]>([]);
  protected readonly applying = signal(false);
  protected readonly couponError = signal('');
  protected readonly couponForm = inject(NonNullableFormBuilder).group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9]{3,20}$/)]],
  });
  private readonly couponCode = this.couponForm.controls.code;

  constructor() {
    this.offers.load(() => this.couponService.offers());
    this.refreshPrices();
  }

  /** Pick up price changes / sold-out dishes made by the admin since items were added. */
  private refreshPrices(): void {
    if (this.cart.isEmpty()) {
      return;
    }
    this.foods.getByIds(this.cart.foodIds()).subscribe((catalogue) => {
      const { removed, repriced } = this.cart.syncWithCatalogue(catalogue);
      if (removed.length) {
        this.toast.warning('Some items were removed', `${removed.join(', ')} ${removed.length > 1 ? 'are' : 'is'} no longer available.`);
      }
      if (repriced.length) {
        this.toast.info('Prices updated', `Latest prices applied for ${repriced.join(', ')}.`);
      }
    });
  }

  setQty(item: CartItem, qty: number): void {
    this.cart.setQuantity(item.foodId, qty);
    if (qty === 0) {
      this.toast.info('Removed from cart', item.name);
    }
  }

  remove(item: CartItem): void {
    this.cart.remove(item.foodId);
    this.toast.info('Removed from cart', item.name);
  }

  async clearCart(): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Clear your cart?', message: 'All items and any applied coupon will be removed.', confirmText: 'Clear cart', tone: 'danger' });
    if (ok) {
      this.cart.clear();
      this.toast.info('Cart cleared');
    }
  }

  applyCoupon(code = this.couponCode.value): void {
    this.couponCode.setValue(code.toUpperCase());
    if (this.couponCode.invalid) {
      this.couponCode.markAsTouched();
      this.couponError.set('Enter a valid coupon code (letters and numbers only).');
      return;
    }
    this.applying.set(true);
    this.couponError.set('');
    this.cart
      .applyCoupon(this.couponCode.value)
      .pipe(finalize(() => this.applying.set(false)))
      .subscribe({
        next: (result) => {
          if (result.valid) {
            this.toast.success('Coupon applied', result.message);
            this.couponCode.reset();
          } else {
            this.couponError.set(result.message);
          }
        },
        error: (err: unknown) => this.couponError.set(toApiError(err).detail),
      });
  }

  removeCoupon(): void {
    this.cart.removeCoupon();
    this.toast.info('Coupon removed');
  }
}
