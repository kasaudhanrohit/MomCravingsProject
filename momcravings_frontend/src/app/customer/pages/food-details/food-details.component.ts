import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MEAL_TYPE_LABEL, SPICE_LABEL } from '../../../core/constants';
import { FoodItem } from '../../../core/models';
import { CartService, MAX_QTY_PER_ITEM } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { FoodService } from '../../../core/services/food.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable } from '../../../core/utils';
import { DietIndicatorComponent } from '../../../shared/components/diet-indicator.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector.component';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { Time12Pipe } from '../../../shared/pipes/time12.pipe';
import { FoodCardComponent } from '../../components/food-card/food-card.component';

@Component({
  selector: 'app-food-details',
  imports: [RouterLink, DietIndicatorComponent, QuantitySelectorComponent, ImgFallbackDirective, InrPipe, Time12Pipe, LoaderComponent, EmptyStateComponent, FoodCardComponent],
  templateUrl: './food-details.component.html',
  styleUrl: './food-details.component.scss',
})
export class FoodDetailsComponent {
  /** Route param :slug. */
  readonly slug = input.required<string>();

  private readonly foods = inject(FoodService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly categories = inject(CategoryService);
  protected readonly settings = inject(SettingsService);

  protected readonly food = new Loadable<FoodItem | null>(null);
  protected readonly related = new Loadable<FoodItem[]>([]);
  protected readonly activeImage = signal(0);
  protected readonly quantity = signal(1);
  protected readonly maxQty = MAX_QTY_PER_ITEM;

  protected readonly inCart = computed(() => {
    const f = this.food.data();
    return f ? this.cart.quantityOf(f.id) : 0;
  });
  protected readonly images = computed(() => {
    const f = this.food.data();
    return f ? [...new Set([f.imageUrl, ...f.gallery])] : [];
  });
  protected readonly mealLabel = computed(() => (this.food.data() ? MEAL_TYPE_LABEL[this.food.data()!.mealType] : ''));
  protected readonly spiceLabel = computed(() => SPICE_LABEL[this.food.data()?.spiceLevel ?? 0]);
  protected readonly spiceDots = [1, 2, 3];

  constructor() {
    this.categories.load().subscribe();
    effect(() => {
      const slug = this.slug();
      untracked(() => {
        this.activeImage.set(0);
        this.quantity.set(1);
        this.food.load(() => this.foods.getBySlug(slug));
      });
    });
    effect(() => {
      const f = this.food.data();
      if (f) {
        untracked(() => this.related.load(() => this.foods.related(f)));
      }
    });
  }

  addToCart(): void {
    const f = this.food.data();
    if (!f) {
      return;
    }
    this.cart.add(f, this.quantity());
    this.toast.success(`${this.quantity()} × ${f.name} added to cart`);
    this.quantity.set(1);
  }

  buyNow(): void {
    this.addToCart();
    void this.router.navigateByUrl('/cart');
  }
}
