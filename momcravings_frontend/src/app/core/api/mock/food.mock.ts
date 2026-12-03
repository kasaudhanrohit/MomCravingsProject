import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_FOODS } from '../../data/foods.data';
import { FoodItem, FoodQuery, FoodUpsertRequest } from '../../models';
import { StorageService } from '../../services/storage.service';
import { applyFoodQuery, newId, slugify } from '../../utils';
import { FoodApi } from '../food.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

@Injectable()
export class MockFoodApi extends FoodApi {
  private readonly foods = new MockCollection<FoodItem>(inject(StorageService), STORAGE_KEYS.foods, () => SEED_FOODS);

  search(query: FoodQuery): Observable<FoodItem[]> {
    return mockCall(() => applyFoodQuery(this.foods.all(), query));
  }

  getBySlug(slug: string): Observable<FoodItem> {
    return mockCall(() => {
      const food = this.foods.all().find((f) => f.slug === slug);
      if (!food) {
        throw apiError(404, 'We could not find that dish.', 'Not found');
      }
      return food;
    });
  }

  getByIds(ids: string[]): Observable<FoodItem[]> {
    return mockCall(() => {
      const wanted = new Set(ids);
      return this.foods.all().filter((f) => wanted.has(f.id));
    });
  }

  create(request: FoodUpsertRequest): Observable<FoodItem> {
    return mockCall(() => {
      const now = new Date().toISOString();
      return this.foods.insert({
        ...request,
        id: newId('f-'),
        slug: this.uniqueSlug(request.name),
        popularity: 50,
        rating: 0,
        ratingCount: 0,
        createdAt: now,
        updatedAt: now,
      });
    });
  }

  update(id: string, request: FoodUpsertRequest): Observable<FoodItem> {
    return mockCall(() => {
      const existing = this.foods.get(id, 'Food');
      const slug = existing.name === request.name ? existing.slug : this.uniqueSlug(request.name, id);
      return this.foods.update(id, { ...request, slug, updatedAt: new Date().toISOString() }, 'Food');
    });
  }

  setAvailability(id: string, available: boolean): Observable<FoodItem> {
    return mockCall(() => this.foods.update(id, { available, updatedAt: new Date().toISOString() }, 'Food'));
  }

  delete(id: string): Observable<void> {
    return mockCall(() => this.foods.remove(id, 'Food'));
  }

  private uniqueSlug(name: string, ignoreId?: string): string {
    const base = slugify(name) || 'dish';
    let slug = base;
    for (let n = 2; this.foods.all().some((f) => f.slug === slug && f.id !== ignoreId); n++) {
      slug = `${base}-${n}`;
    }
    return slug;
  }
}
