import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_CATEGORIES } from '../../data/categories.data';
import { SEED_FOODS } from '../../data/foods.data';
import { Category, CategoryUpsertRequest, FoodItem } from '../../models';
import { StorageService } from '../../services/storage.service';
import { newId, slugify } from '../../utils';
import { CategoryApi } from '../category.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

@Injectable()
export class MockCategoryApi extends CategoryApi {
  private readonly storage = inject(StorageService);
  private readonly categories = new MockCollection<Category>(this.storage, STORAGE_KEYS.categories, () => SEED_CATEGORIES);

  list(): Observable<Category[]> {
    return mockCall(() => [...this.categories.all()].sort((a, b) => a.sortOrder - b.sortOrder));
  }

  create(request: CategoryUpsertRequest): Observable<Category> {
    return mockCall(() => {
      this.assertUniqueName(request.name);
      return this.categories.insert({ ...request, id: newId('c-'), slug: slugify(request.name) });
    });
  }

  update(id: string, request: CategoryUpsertRequest): Observable<Category> {
    return mockCall(() => {
      this.assertUniqueName(request.name, id);
      return this.categories.update(id, { ...request, slug: slugify(request.name) }, 'Category');
    });
  }

  delete(id: string): Observable<void> {
    return mockCall(() => {
      const foods = this.storage.get<FoodItem[]>(STORAGE_KEYS.foods) ?? SEED_FOODS;
      const inUse = foods.filter((f) => f.categoryId === id).length;
      if (inUse) {
        throw apiError(409, `This category still has ${inUse} food item(s). Move or delete them first.`, 'Category in use');
      }
      this.categories.remove(id, 'Category');
    });
  }

  private assertUniqueName(name: string, ignoreId?: string): void {
    if (this.categories.all().some((c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== ignoreId)) {
      throw apiError(409, 'A category with this name already exists.', 'Duplicate category', { name: 'Already exists' });
    }
  }
}
