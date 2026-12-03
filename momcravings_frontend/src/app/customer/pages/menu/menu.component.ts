import { Component, computed, effect, inject, input, linkedSignal, signal, untracked } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { DietType, FoodItem, FoodQuery, FoodSort, MealPeriod } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { FoodService, PRICE_BANDS, SORT_OPTIONS } from '../../../core/services/food.service';
import { Loadable } from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { FoodCardComponent } from '../../components/food-card/food-card.component';

@Component({
  selector: 'app-menu',
  imports: [PageHeaderComponent, FoodCardComponent, LoaderComponent, ErrorStateComponent, EmptyStateComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss',
})
export class MenuComponent {
  private readonly foods = inject(FoodService);
  protected readonly categories = inject(CategoryService);
  private readonly router = inject(Router);

  /** ?category=<slug> bound via withComponentInputBinding(). */
  readonly category = input<string | undefined>();

  protected readonly priceBands = PRICE_BANDS;
  protected readonly sortOptions = SORT_OPTIONS;
  protected readonly dietOptions: { v: DietType | ''; l: string }[] = [
    { v: '', l: 'All' },
    { v: 'VEG', l: 'Veg' },
    { v: 'NON_VEG', l: 'Non-veg' },
  ];
  protected readonly mealOptions: { v: MealPeriod | ''; l: string }[] = [
    { v: '', l: 'Any time' },
    { v: 'LUNCH', l: 'Lunch' },
    { v: 'DINNER', l: 'Dinner' },
  ];

  protected readonly searchText = signal('');
  protected readonly categorySlug = linkedSignal(() => this.category() ?? '');
  protected readonly diet = signal<DietType | ''>('');
  protected readonly meal = signal<MealPeriod | ''>('');
  protected readonly priceBandId = signal('any');
  protected readonly availableOnly = signal(false);
  protected readonly sort = signal<FoodSort>('popularity');
  protected readonly filtersOpen = signal(false);

  private readonly debouncedSearch = toSignal(toObservable(this.searchText).pipe(debounceTime(250), distinctUntilChanged()), { initialValue: '' });

  protected readonly results = new Loadable<FoodItem[]>([]);

  protected readonly query = computed<FoodQuery>(() => {
    const band = this.foods.priceBand(this.priceBandId());
    return {
      search: this.debouncedSearch() || undefined,
      categoryId: this.categorySlug() ? this.categories.bySlug(this.categorySlug())?.id : undefined,
      dietType: this.diet() || undefined,
      mealType: this.meal() || undefined,
      minPrice: band.min,
      maxPrice: band.max,
      availableOnly: this.availableOnly() || undefined,
      sort: this.sort(),
    };
  });

  protected readonly activeFilterCount = computed(
    () => [this.categorySlug(), this.diet(), this.meal(), this.priceBandId() !== 'any', this.availableOnly(), this.debouncedSearch()].filter(Boolean).length,
  );

  protected readonly heading = computed(() => (this.categorySlug() && this.categories.bySlug(this.categorySlug())?.name) || 'Our Menu');

  constructor() {
    this.categories.load().subscribe({ error: () => this.results.error.set('Could not load categories.') });
    effect(() => {
      const q = this.query();
      if (!this.categories.all().length) {
        return; // wait until category slugs can be resolved
      }
      untracked(() => this.results.load(() => this.foods.search(q)));
    });
  }

  selectCategory(slug: string): void {
    this.categorySlug.set(slug);
    void this.router.navigate([], { queryParams: { category: slug || null }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  clearFilters(): void {
    this.searchText.set('');
    this.diet.set('');
    this.meal.set('');
    this.priceBandId.set('any');
    this.availableOnly.set(false);
    this.selectCategory('');
  }

  onSearch(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as FoodSort);
  }
}
