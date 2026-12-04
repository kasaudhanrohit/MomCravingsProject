import { Component, RESPONSE_INIT, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { MEAL_TYPE_LABEL, SPICE_LABEL } from '../../../core/constants';
import { FoodItem } from '../../../core/models';
import { CartService, MAX_QTY_PER_ITEM } from '../../../core/services/cart.service';
import { CategoryService } from '../../../core/services/category.service';
import { SeoService } from '../../../core/services/seo.service';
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
  private readonly seo = inject(SeoService);
  private readonly title = inject(Title);
  private readonly response = inject(RESPONSE_INIT, { optional: true });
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
    // Dish-specific title, meta tags and structured data (rendered into the HTML by SSR).
    effect(() => {
      const f = this.food.data();
      const notFound = !this.food.loading() && !!this.food.error();
      untracked(() => (f ? this.applySeo(f) : notFound && this.markNotFound()));
    });
  }

  private applySeo(f: FoodItem): void {
    const brand = this.settings.settings().businessName;
    const title = `${f.name} – ₹${f.price} | ${brand}`;
    const description = truncate(`${f.name} (${f.dietType === 'VEG' ? 'veg' : 'non-veg'}, ₹${f.price}): ${f.description}`, 160);
    const url = this.seo.absoluteUrl(`/menu/${f.slug}`);
    const category = this.categories.get(f.categoryId);

    this.title.setTitle(title);
    this.seo.apply({ title, description, path: `/menu/${f.slug}`, image: f.imageUrl, type: 'product' });
    this.seo.setJsonLd([
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: f.name,
        description: f.description,
        image: this.images().map((src) => this.seo.absoluteUrl(src)),
        url,
        sku: f.id,
        brand: { '@type': 'Brand', name: brand },
        ...(category ? { category: category.name } : {}),
        ...(f.ratingCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: f.rating, reviewCount: f.ratingCount, bestRating: 5 } } : {}),
        offers: {
          '@type': 'Offer',
          price: f.price,
          priceCurrency: 'INR',
          url,
          availability: f.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: this.seo.absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Menu', item: this.seo.absoluteUrl('/menu') },
          { '@type': 'ListItem', position: 3, name: f.name, item: url },
        ],
      },
    ]);
  }

  /** Unknown slug: real 404 status for crawlers during SSR and keep it out of the index. */
  private markNotFound(): void {
    if (this.response) {
      this.response.status = 404;
    }
    this.seo.apply({ title: this.title.getTitle(), description: 'This dish could not be found.', path: `/menu/${this.slug()}`, noindex: true });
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

function truncate(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}
