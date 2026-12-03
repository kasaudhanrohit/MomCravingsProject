import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { STORAGE_KEYS } from '../constants';
import { CartItem, CartTotals, Coupon, CouponValidationResult, FoodItem, FulfilmentType } from '../models';
import { deliveryChargeFor, evaluateCoupon } from '../utils';
import { CouponService } from './coupon.service';
import { SettingsService } from './settings.service';
import { StorageService } from './storage.service';

export const MAX_QTY_PER_ITEM = 20;

export interface CatalogueSyncResult {
  removed: string[];
  repriced: string[];
}

/** Client-side cart persisted to localStorage. Prices are re-validated by the backend at checkout. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storage = inject(StorageService);
  private readonly settings = inject(SettingsService);
  private readonly coupons = inject(CouponService);

  private readonly _items = signal<CartItem[]>(this.storage.get<CartItem[]>(STORAGE_KEYS.cart) ?? []);
  private readonly _coupon = signal<Coupon | null>(this.storage.get<Coupon>(STORAGE_KEYS.cartCoupon));
  /** Chosen at checkout; the cart page always estimates for home delivery. */
  readonly fulfilment = signal<FulfilmentType>('DELIVERY');

  readonly items = this._items.asReadonly();
  readonly coupon = this._coupon.asReadonly();
  readonly itemCount = computed(() => this._items().reduce((sum, i) => sum + i.quantity, 0));
  readonly subtotal = computed(() => this._items().reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  readonly isEmpty = computed(() => this._items().length === 0);

  /** Live coupon check: a coupon can become invalid when items are removed. */
  readonly couponResult = computed<CouponValidationResult | null>(() => {
    const coupon = this._coupon();
    return coupon ? evaluateCoupon(coupon, this.subtotal()) : null;
  });

  readonly totals = computed<CartTotals>(() => {
    const subtotal = this.subtotal();
    const discount = this.couponResult()?.valid ? this.couponResult()!.discount : 0;
    const deliveryCharge = deliveryChargeFor(this.settings.settings(), subtotal - discount, this.fulfilment());
    return { itemCount: this.itemCount(), subtotal, discount, deliveryCharge, total: subtotal - discount + deliveryCharge };
  });

  readonly minimumOrder = computed(() => this.settings.settings().minimumOrderAmount);
  readonly belowMinimum = computed(() => !this.isEmpty() && this.subtotal() < this.minimumOrder());
  /** Amount still needed for free delivery (0 when already free or not applicable). */
  readonly amountForFreeDelivery = computed(() => {
    const t = this.totals();
    return t.deliveryCharge > 0 ? Math.max(0, this.settings.settings().freeDeliveryAbove - (t.subtotal - t.discount)) : 0;
  });

  quantityOf(foodId: string): number {
    return this._items().find((i) => i.foodId === foodId)?.quantity ?? 0;
  }

  add(food: Pick<FoodItem, 'id' | 'name' | 'imageUrl' | 'price'>, quantity = 1): void {
    const existing = this._items().find((i) => i.foodId === food.id);
    if (existing) {
      this.setQuantity(food.id, existing.quantity + quantity);
      return;
    }
    this.commit([
      ...this._items(),
      { foodId: food.id, name: food.name, imageUrl: food.imageUrl, unitPrice: food.price, quantity: clampQty(quantity) },
    ]);
  }

  setQuantity(foodId: string, quantity: number): void {
    if (quantity <= 0) {
      this.remove(foodId);
      return;
    }
    this.commit(this._items().map((i) => (i.foodId === foodId ? { ...i, quantity: clampQty(quantity) } : i)));
  }

  remove(foodId: string): void {
    this.commit(this._items().filter((i) => i.foodId !== foodId));
  }

  clear(): void {
    this.commit([]);
    this.removeCoupon();
  }

  applyCoupon(code: string): Observable<CouponValidationResult> {
    return this.coupons.validate(code, this.subtotal()).pipe(
      tap((result) => {
        if (result.valid && result.coupon) {
          this._coupon.set(result.coupon);
          this.storage.set(STORAGE_KEYS.cartCoupon, result.coupon);
        }
      }),
    );
  }

  removeCoupon(): void {
    this._coupon.set(null);
    this.storage.remove(STORAGE_KEYS.cartCoupon);
  }

  /**
   * Align cart lines with the latest catalogue: drop dishes that were removed or
   * marked unavailable and pick up price/name/image changes.
   */
  syncWithCatalogue(catalogue: FoodItem[]): CatalogueSyncResult {
    const byId = new Map(catalogue.map((f) => [f.id, f]));
    const removed: string[] = [];
    const repriced: string[] = [];
    const next: CartItem[] = [];
    for (const item of this._items()) {
      const food = byId.get(item.foodId);
      if (!food || !food.available) {
        removed.push(item.name);
        continue;
      }
      if (food.price !== item.unitPrice) {
        repriced.push(food.name);
      }
      next.push({ ...item, name: food.name, imageUrl: food.imageUrl, unitPrice: food.price });
    }
    if (removed.length || repriced.length || next.some((n, i) => n.name !== this._items()[i]?.name)) {
      this.commit(next);
    }
    return { removed, repriced };
  }

  foodIds(): string[] {
    return this._items().map((i) => i.foodId);
  }

  private commit(items: CartItem[]): void {
    this._items.set(items);
    this.storage.set(STORAGE_KEYS.cart, items);
  }
}

function clampQty(qty: number): number {
  return Math.min(MAX_QTY_PER_ITEM, Math.max(1, Math.floor(qty)));
}
