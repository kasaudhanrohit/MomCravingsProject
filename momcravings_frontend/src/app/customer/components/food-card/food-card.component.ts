import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MEAL_TYPE_LABEL } from '../../../core/constants';
import { FoodItem } from '../../../core/models';
import { CartService, MAX_QTY_PER_ITEM } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { DietIndicatorComponent } from '../../../shared/components/diet-indicator.component';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector.component';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { InrPipe } from '../../../shared/pipes/inr.pipe';

@Component({
  selector: 'app-food-card',
  imports: [RouterLink, DietIndicatorComponent, QuantitySelectorComponent, ImgFallbackDirective, InrPipe],
  templateUrl: './food-card.component.html',
  styleUrl: './food-card.component.scss',
})
export class FoodCardComponent {
  readonly food = input.required<FoodItem>();
  readonly categoryName = input('');
  readonly special = input(false);

  protected readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  protected readonly maxQty = MAX_QTY_PER_ITEM;

  protected readonly inCart = computed(() => this.cart.quantityOf(this.food().id));
  protected readonly mealLabel = computed(() => MEAL_TYPE_LABEL[this.food().mealType]);
  protected readonly offPercent = computed(() => {
    const { mrp, price } = this.food();
    return mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  });

  add(): void {
    this.cart.add(this.food());
    this.toast.success('Added to cart', this.food().name);
  }

  setQty(qty: number): void {
    this.cart.setQuantity(this.food().id, qty);
    if (qty === 0) {
      this.toast.info('Removed from cart', this.food().name);
    }
  }
}
