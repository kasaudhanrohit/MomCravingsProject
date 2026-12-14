import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MEAL_TYPE_LABEL, SPICE_LABEL } from '../../../core/constants';
import { DietType, FoodItem, FoodUpsertRequest, MealType } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { FoodService } from '../../../core/services/food.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, downloadCsv, toApiError } from '../../../core/utils';
import { DietIndicatorComponent } from '../../../shared/components/diet-indicator.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { PaginationComponent } from '../../../shared/components/pagination.component';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { applyServerErrors } from '../../../shared/form-errors';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { splitList } from '../../admin-shared';

@Component({
  selector: 'app-admin-foods',
  imports: [FormsModule, ReactiveFormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, PaginationComponent, DietIndicatorComponent, ImgFallbackDirective, InrPipe],
  templateUrl: './foods.component.html',
})
export class AdminFoodsComponent {
  private readonly foodService = inject(FoodService);
  protected readonly categories = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly mealLabel = MEAL_TYPE_LABEL;
  protected readonly spiceLabels = SPICE_LABEL;
  protected readonly foods = new Loadable<FoodItem[]>([]);
  protected readonly search = signal('');
  protected readonly categoryId = signal('');
  protected readonly mealType = signal<MealType | ''>('');
  protected readonly availability = signal<'' | 'available' | 'sold-out'>('');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(20);
  protected readonly busyId = signal<string | null>(null);

  protected readonly editing = signal<FoodItem | null>(null);
  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    categoryId: ['', Validators.required],
    mealType: ['BOTH' as MealType, Validators.required],
    dietType: ['VEG' as DietType, Validators.required],
    price: [0, [Validators.required, Validators.min(1), Validators.max(100000)]],
    mrp: [null as number | null, [Validators.min(1), Validators.max(100000)]],
    imageUrl: ['', Validators.maxLength(500)],
    gallery: [''],
    description: ['', Validators.maxLength(2000)],
    ingredients: [''],
    dietaryInfo: [''],
    calories: [null as number | null, [Validators.min(0), Validators.max(10000)]],
    spiceLevel: [1, [Validators.min(0), Validators.max(3)]],
    available: [true],
    featured: [false],
  });

  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    const cat = this.categoryId();
    const meal = this.mealType();
    const avail = this.availability();
    return this.foods
      .data()
      .filter((f) => !term || f.name.toLowerCase().includes(term) || f.slug.includes(term))
      .filter((f) => !cat || f.categoryId === cat)
      .filter((f) => !meal || f.mealType === meal)
      .filter((f) => !avail || (avail === 'available' ? f.available : !f.available));
  });
  protected readonly visible = computed(() => this.filtered().slice((this.page() - 1) * this.pageSize(), this.page() * this.pageSize()));
  protected readonly soldOut = computed(() => this.foods.data().filter((f) => !f.available).length);

  constructor() {
    this.categories.load().subscribe({ error: () => undefined });
    this.load();
  }

  protected load(): void {
    this.foods.load(() => this.foodService.search({ sort: 'name' }));
  }

  protected filter(apply: () => void): void {
    apply();
    this.page.set(1);
  }

  protected toggleAvailable(food: FoodItem): void {
    this.busyId.set(food.id);
    this.foodService.setAvailability(food.id, !food.available).subscribe({
      next: (updated) => {
        this.busyId.set(null);
        this.replace(updated);
        this.toast.success(updated.available ? `${updated.name} is back on the menu` : `${updated.name} marked sold out`);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.toast.error('Not updated', toApiError(err).detail);
      },
    });
  }

  protected openForm(food: FoodItem | null): void {
    this.editing.set(food);
    this.formError.set(null);
    this.form.reset({
      name: food?.name ?? '',
      categoryId: food?.categoryId ?? this.categories.all()[0]?.id ?? '',
      mealType: food?.mealType ?? 'BOTH',
      dietType: food?.dietType ?? 'VEG',
      price: food?.price ?? 0,
      mrp: food?.mrp ?? null,
      imageUrl: food?.imageUrl ?? '',
      gallery: (food?.gallery ?? []).join('\n'),
      description: food?.description ?? '',
      ingredients: (food?.ingredients ?? []).join(', '),
      dietaryInfo: (food?.dietaryInfo ?? []).join(', '),
      calories: food?.calories ?? null,
      spiceLevel: food?.spiceLevel ?? 1,
      available: food?.available ?? true,
      featured: food?.featured ?? false,
    });
    this.formOpen.set(true);
  }

  protected save(): void {
    const v = this.form.getRawValue();
    if (v.mrp !== null && v.mrp < v.price) {
      this.form.controls.mrp.setErrors({ belowPrice: true });
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const request: FoodUpsertRequest = {
      name: v.name.trim(),
      categoryId: v.categoryId,
      mealType: v.mealType,
      dietType: v.dietType,
      price: Number(v.price),
      mrp: v.mrp ? Number(v.mrp) : undefined,
      imageUrl: v.imageUrl.trim(),
      gallery: splitList(v.gallery),
      description: v.description.trim(),
      ingredients: splitList(v.ingredients),
      dietaryInfo: splitList(v.dietaryInfo),
      calories: v.calories === null || (v.calories as unknown) === '' ? undefined : Number(v.calories),
      spiceLevel: Number(v.spiceLevel) as FoodItem['spiceLevel'],
      available: v.available,
      featured: v.featured,
    };
    const editing = this.editing();
    this.saving.set(true);
    this.formError.set(null);
    (editing ? this.foodService.update(editing.id, request) : this.foodService.create(request)).subscribe({
      next: (food) => {
        this.saving.set(false);
        this.formOpen.set(false);
        if (editing) {
          this.replace(food);
        } else {
          this.foods.data.update((list) => [...list, food].sort((a, b) => a.name.localeCompare(b.name)));
        }
        this.toast.success(editing ? 'Dish updated' : 'Dish added', food.name);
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

  protected async remove(food: FoodItem): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${food.name}?`,
      message: 'The dish disappears from the menu and its page. Past orders keep their copy. To hide it for a while, mark it sold out instead.',
      confirmText: 'Delete dish',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.foodService.delete(food.id).subscribe({
      next: () => {
        this.foods.data.update((list) => list.filter((f) => f.id !== food.id));
        this.toast.success('Dish deleted', food.name);
      },
      error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
    });
  }

  protected exportCsv(): void {
    const columns = ['Name', 'Category', 'Meal', 'Diet', 'Price', 'MRP', 'Available', 'Featured', 'Rating'];
    downloadCsv(
      'dishes',
      columns,
      this.filtered().map((f) => ({
        Name: f.name,
        Category: this.categories.nameOf(f.categoryId),
        Meal: MEAL_TYPE_LABEL[f.mealType],
        Diet: f.dietType === 'VEG' ? 'Veg' : 'Non-veg',
        Price: f.price,
        MRP: f.mrp ?? '',
        Available: f.available ? 'Yes' : 'No',
        Featured: f.featured ? 'Yes' : 'No',
        Rating: f.rating,
      })),
    );
  }

  private replace(food: FoodItem): void {
    this.foods.data.update((list) => list.map((f) => (f.id === food.id ? food : f)));
  }
}
