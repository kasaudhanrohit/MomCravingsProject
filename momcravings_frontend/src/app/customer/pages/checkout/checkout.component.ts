import { isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, computed, effect, inject, signal, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CartItem, FoodItem, FulfilmentType, IsoDate, MealPeriod, Order, PaymentMethod, PickupLocation } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { FoodService } from '../../../core/services/food.service';
import { OrderService } from '../../../core/services/order.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import {
  Loadable,
  MEAL_PERIODS,
  addDays,
  closedReason,
  cutoffOf,
  formatTime,
  orderableDates,
  parseIsoDate,
  servedIn,
  slotsFor,
  toApiError,
  toIsoDate,
} from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { AddressDialogComponent } from '../../components/address-dialog/address-dialog.component';

interface PeriodOption {
  period: MealPeriod;
  label: string;
  /** Why it can't be chosen, or null. */
  unavailable: string | null;
}

const PERIOD_LABEL: Record<MealPeriod, string> = { LUNCH: 'Lunch', DINNER: 'Dinner' };

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, ReactiveFormsModule, PageHeaderComponent, EmptyStateComponent, LoaderComponent, ImgFallbackDirective, InrPipe, AddressDialogComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);
  protected readonly settings = inject(SettingsService);
  private readonly orders = inject(OrderService);
  private readonly foods = inject(FoodService);
  private readonly toast = inject(ToastService);

  protected readonly periodLabel = PERIOD_LABEL;
  protected readonly pickupLocations = new Loadable<PickupLocation[]>([]);
  /** Latest catalogue rows for the dishes in the cart (meal type, availability, price). */
  private readonly catalogue = signal<Map<string, FoodItem>>(new Map());
  protected readonly catalogueLoaded = signal(false);

  /** Re-read every minute so a cut-off passing while the page is open is noticed. */
  private readonly now = signal(new Date());

  protected readonly fulfilment = this.cart.fulfilment;
  protected readonly addressId = signal<string | null>(null);
  protected readonly pickupId = signal<string | null>(null);
  protected readonly date = signal<IsoDate | null>(null);
  protected readonly period = signal<MealPeriod | null>(null);
  protected readonly slotId = signal<string | null>(null);
  protected readonly payment = signal<PaymentMethod>('COD');
  protected readonly notes = inject(NonNullableFormBuilder).control('', Validators.maxLength(300));

  protected readonly addressDialogOpen = signal(false);
  protected readonly placing = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly placed = signal<Order | null>(null);

  protected readonly addresses = computed(() => this.auth.currentUser()?.addresses ?? []);
  protected readonly selectedAddress = computed(() => this.addresses().find((a) => a.id === this.addressId()) ?? null);
  protected readonly selectedPickup = computed(() => this.pickupLocations.data().find((l) => l.id === this.pickupId()) ?? null);

  protected readonly dates = computed(() => orderableDates(this.settings.settings(), this.now()));

  /** Cart lines that can't be served in the period, with the meal they are served at. */
  private unservable(period: MealPeriod): CartItem[] {
    const foods = this.catalogue();
    return this.cart.items().filter((i) => {
      const food = foods.get(i.foodId);
      return food ? !servedIn(food.mealType, period) : false;
    });
  }

  protected readonly periodOptions = computed<PeriodOption[]>(() => {
    const date = this.date();
    if (!date) {
      return [];
    }
    const s = this.settings.settings();
    return MEAL_PERIODS.map((period) => {
      let unavailable = closedReason(s, date, period, this.now());
      if (!unavailable) {
        const misfits = this.unservable(period);
        if (misfits.length) {
          unavailable = `${misfits.map((i) => i.name).join(', ')} ${misfits.length > 1 ? "aren't" : "isn't"} served at ${period.toLowerCase()}.`;
        }
      }
      return { period, label: `${PERIOD_LABEL[period]} · order by ${formatTime(cutoffOf(s, period))}`, unavailable };
    });
  });

  protected readonly slots = computed(() => {
    const period = this.period();
    return period ? slotsFor(this.settings.settings(), period) : [];
  });

  /** Lunch-only and dinner-only dishes in one cart: no single slot can serve them all. */
  protected readonly mixedMeals = computed(
    () => this.catalogueLoaded() && MEAL_PERIODS.every((p) => this.unservable(p).length > 0),
  );

  /** The applied coupon is sent only while it is still valid for the current cart. */
  protected readonly couponCode = computed(() => (this.cart.couponResult()?.valid ? this.cart.coupon()?.code : undefined));

  protected readonly missing = computed<string | null>(() => {
    if (this.fulfilment() === 'DELIVERY' && !this.selectedAddress()) {
      return 'Add or choose a delivery address.';
    }
    if (this.fulfilment() === 'PICKUP' && !this.selectedPickup()) {
      return 'Choose a pickup point.';
    }
    const option = this.periodOptions().find((o) => o.period === this.period());
    if (!this.date() || !option || option.unavailable || !this.slots().some((s) => s.id === this.slotId())) {
      return 'Choose a date and time slot.';
    }
    if (this.cart.belowMinimum()) {
      return `Minimum order value is ₹${this.cart.minimumOrder()}.`;
    }
    return null;
  });

  constructor() {
    this.pickupLocations.load(() => this.settings.pickupLocations());
    this.loadCatalogue();
    this.addressId.set(this.addresses().find((a) => a.isDefault)?.id ?? this.addresses()[0]?.id ?? null);

    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.now.set(new Date()), 60_000);
      inject(DestroyRef).onDestroy(() => clearInterval(timer));
    }
    // The cart page always estimates for home delivery.
    inject(DestroyRef).onDestroy(() => this.cart.fulfilment.set('DELIVERY'));

    // Keep a valid date / meal / slot selected as the clock moves, the catalogue loads or the cart changes.
    effect(() => {
      const dates = this.dates();
      const date = this.date();
      if (!date || !dates.includes(date)) {
        this.date.set(dates[0] ?? null);
      }
    });
    effect(() => {
      const options = this.periodOptions();
      const current = options.find((o) => o.period === this.period());
      if (!current || current.unavailable) {
        untracked(() => this.selectPeriod(options.find((o) => !o.unavailable)?.period ?? null));
      }
    });
    // Default pickup point once the list arrives.
    effect(() => {
      const locations = this.pickupLocations.data();
      if (!locations.some((l) => l.id === this.pickupId())) {
        this.pickupId.set(locations[0]?.id ?? null);
      }
    });
  }

  private loadCatalogue(): void {
    if (this.cart.isEmpty()) {
      return;
    }
    this.foods.getByIds(this.cart.foodIds()).subscribe({
      next: (foods) => {
        const { removed, repriced } = this.cart.syncWithCatalogue(foods);
        if (removed.length) {
          this.toast.warning('Some items were removed', `${removed.join(', ')} ${removed.length > 1 ? 'are' : 'is'} no longer available.`);
        }
        if (repriced.length) {
          this.toast.info('Prices updated', `Latest prices applied for ${repriced.join(', ')}.`);
        }
        this.catalogue.set(new Map(foods.map((f) => [f.id, f])));
        this.catalogueLoaded.set(true);
      },
      // The API re-checks everything when the order is placed.
      error: () => this.catalogueLoaded.set(true),
    });
  }

  setFulfilment(type: FulfilmentType): void {
    this.fulfilment.set(type);
    this.errorMessage.set('');
  }

  selectDate(date: IsoDate): void {
    this.date.set(date);
    this.errorMessage.set('');
  }

  selectPeriod(period: MealPeriod | null): void {
    this.period.set(period);
    const slots = period ? slotsFor(this.settings.settings(), period) : [];
    if (!slots.some((s) => s.id === this.slotId())) {
      this.slotId.set(slots[0]?.id ?? null);
    }
  }

  dateLabel(date: IsoDate): { day: string; date: string } {
    const today = toIsoDate(this.now());
    const d = parseIsoDate(date);
    const day =
      date === today ? 'Today' : date === toIsoDate(addDays(parseIsoDate(today), 1)) ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' });
    return { day, date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) };
  }

  longDate(date: IsoDate): string {
    return parseIsoDate(date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  onAddressSaved(event: { address: { id: string } }): void {
    this.addressId.set(event.address.id);
    this.addressDialogOpen.set(false);
    this.toast.success('Address saved');
  }

  placeOrder(): void {
    if (this.missing() || this.placing() || this.notes.invalid) {
      return;
    }
    const delivery = this.fulfilment() === 'DELIVERY';
    this.placing.set(true);
    this.errorMessage.set('');
    this.orders
      .place({
        items: this.cart.items().map((i) => ({ foodId: i.foodId, quantity: i.quantity })),
        couponCode: this.couponCode(),
        fulfilmentType: this.fulfilment(),
        addressId: delivery ? this.addressId()! : undefined,
        pickupLocationId: delivery ? undefined : this.pickupId()!,
        scheduledDate: this.date()!,
        slotId: this.slotId()!,
        paymentMethod: this.payment(),
        notes: this.notes.value.trim() || undefined,
      })
      .pipe(finalize(() => this.placing.set(false)))
      .subscribe({
        next: (order) => {
          this.placed.set(order);
          this.cart.clear();
          this.toast.success('Order placed!', `Your order number is ${order.orderNumber}.`);
        },
        error: (err: unknown) => {
          const error = toApiError(err);
          this.errorMessage.set(error.detail);
          if (error.status === 409) {
            // A dish sold out or changed: bring the cart up to date.
            this.loadCatalogue();
          }
          if (error.errors?.['scheduledDate']) {
            this.now.set(new Date());
          }
          if (error.errors?.['couponCode']) {
            // The coupon changed since it was applied (expired, deactivated): drop it so the order can go through.
            this.cart.removeCoupon();
            this.errorMessage.set(`${error.detail} The coupon has been removed; review the new total and place the order again.`);
          }
        },
      });
  }
}
