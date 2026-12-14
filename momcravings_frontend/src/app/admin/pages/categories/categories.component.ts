import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Category, CategoryUpsertRequest, FoodItem } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { FoodService } from '../../../core/services/food.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, toApiError } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { applyServerErrors } from '../../../shared/form-errors';

@Component({
  selector: 'app-admin-categories',
  imports: [ReactiveFormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, StatusBadgeComponent],
  template: `
    <div class="adm-page">
      <div class="adm-head">
        <div>
          <h2>Categories</h2>
          <p>Group dishes on the menu page. Hidden categories keep their dishes but don't appear as a filter.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" (click)="openForm(null)"><i class="bi bi-plus-lg"></i> Add category</button>
      </div>

      @if (categories.loading() && !categories.data().length) {
        <app-loader label="Loading categories…" />
      } @else if (categories.error()) {
        <app-error-state title="Couldn't load categories" [message]="categories.error()!" (retry)="categories.reload()" />
      } @else {
        <div class="table-wrap">
          <table class="table adm-table">
            <thead>
              <tr>
                <th class="num">Order</th>
                <th>Category</th>
                <th>Description</th>
                <th class="num">Dishes</th>
                <th>Status</th>
                <th><span class="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (c of categories.data(); track c.id) {
                <tr [class.is-muted]="!c.active">
                  <td class="num">{{ c.sortOrder }}</td>
                  <td>
                    <div class="adm-cell-main">
                      <strong>{{ c.name }}</strong>
                      <small>/{{ c.slug }}</small>
                    </div>
                  </td>
                  <td class="text-muted">{{ c.description || '—' }}</td>
                  <td class="num">{{ dishCounts()[c.id] ?? 0 }}</td>
                  <td><app-status-badge [status]="c.active ? 'ACTIVE' : 'INACTIVE'" /></td>
                  <td>
                    <div class="adm-actions">
                      <button type="button" class="btn btn-ghost btn-icon" (click)="openForm(c)" [attr.aria-label]="'Edit ' + c.name"><i class="bi bi-pencil"></i></button>
                      <button type="button" class="btn btn-ghost btn-icon text-danger" (click)="remove(c)" [attr.aria-label]="'Delete ' + c.name"><i class="bi bi-trash"></i></button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr class="adm-empty-row"><td colspan="6">No categories yet.</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <app-modal [open]="formOpen()" [title]="editing() ? 'Edit ' + editing()!.name : 'Add a category'" [closeOnBackdrop]="false" (closed)="formOpen.set(false)">
      <form id="category-form" [formGroup]="form" (ngSubmit)="save()" novalidate class="stack">
        @if (formError()) {
          <div class="adm-note"><i class="bi bi-exclamation-circle"></i> {{ formError() }}</div>
        }
        <div class="field">
          <label class="label" for="c-name">Name <span class="req">*</span></label>
          <input id="c-name" class="input" formControlName="name" maxlength="80" />
          @if (form.controls.name.touched && form.controls.name.invalid) {
            <span class="field-error">{{ form.controls.name.hasError('server') ? 'A category with this name already exists.' : 'Enter a name (up to 80 characters).' }}</span>
          }
        </div>
        <div class="field">
          <label class="label" for="c-desc">Description</label>
          <textarea id="c-desc" class="textarea" formControlName="description" maxlength="500" rows="3"></textarea>
        </div>
        <div class="field">
          <label class="label" for="c-img">Image URL</label>
          <input id="c-img" class="input" formControlName="imageUrl" maxlength="500" />
        </div>
        <div class="field">
          <label class="label" for="c-order">Position</label>
          <input id="c-order" class="input" type="number" min="0" max="10000" formControlName="sortOrder" />
          <span class="field-hint">Lower numbers come first.</span>
        </div>
        <label class="switch"><input type="checkbox" formControlName="active" /><span></span> Show on the menu page</label>
      </form>
      <div modal-footer>
        <button type="button" class="btn btn-ghost" (click)="formOpen.set(false)">Cancel</button>
        <button type="submit" form="category-form" class="btn btn-primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
      </div>
    </app-modal>
  `,
})
export class AdminCategoriesComponent {
  private readonly categoryService = inject(CategoryService);
  private readonly foodService = inject(FoodService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly categories = new Loadable<Category[]>([]);
  private readonly foods = signal<FoodItem[]>([]);
  protected readonly dishCounts = computed(() =>
    this.foods().reduce<Record<string, number>>((acc, f) => ({ ...acc, [f.categoryId]: (acc[f.categoryId] ?? 0) + 1 }), {}),
  );

  protected readonly editing = signal<Category | null>(null);
  protected readonly formOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(80)]],
    description: ['', Validators.maxLength(500)],
    imageUrl: ['', Validators.maxLength(500)],
    sortOrder: [0, [Validators.min(0), Validators.max(10000)]],
    active: [true],
  });

  constructor() {
    this.load();
    this.foodService.search({}).subscribe({ next: (foods) => this.foods.set(foods), error: () => undefined });
  }

  private load(): void {
    this.categories.load(() => this.categoryService.load(true));
  }

  protected openForm(category: Category | null): void {
    this.editing.set(category);
    this.formError.set(null);
    const nextPosition = Math.max(0, ...this.categories.data().map((c) => c.sortOrder)) + 1;
    this.form.reset({
      name: category?.name ?? '',
      description: category?.description ?? '',
      imageUrl: category?.imageUrl ?? '',
      sortOrder: category?.sortOrder ?? nextPosition,
      active: category?.active ?? true,
    });
    this.formOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const request: CategoryUpsertRequest = { ...v, name: v.name.trim(), description: v.description.trim(), sortOrder: Number(v.sortOrder) };
    const editing = this.editing();
    this.saving.set(true);
    (editing ? this.categoryService.update(editing.id, request) : this.categoryService.create(request)).subscribe({
      next: (category) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(editing ? 'Category updated' : 'Category added', category.name);
        this.load();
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

  protected async remove(category: Category): Promise<void> {
    const ok = await this.confirm.confirm({
      title: `Delete ${category.name}?`,
      message: 'Only empty categories can be deleted. Move its dishes to another category first.',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.categoryService.delete(category.id).subscribe({
      next: () => {
        this.toast.success('Category deleted', category.name);
        this.load();
      },
      error: (err: unknown) => this.toast.error('Not deleted', toApiError(err).detail),
    });
  }
}
