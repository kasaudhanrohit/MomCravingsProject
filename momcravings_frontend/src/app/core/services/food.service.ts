import { Injectable, inject } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { FoodApi } from '../api/food.api';
import { FoodItem, FoodQuery, FoodSort, FoodUpsertRequest } from '../models';

export interface PriceBand {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

export const PRICE_BANDS: PriceBand[] = [
  { id: 'any', label: 'Any price' },
  { id: 'u80', label: 'Under ₹80', max: 79 },
  { id: '80-120', label: '₹80 – ₹120', min: 80, max: 120 },
  { id: '121-150', label: '₹121 – ₹150', min: 121, max: 150 },
  { id: 'o150', label: 'Above ₹150', min: 151 },
];

export const SORT_OPTIONS: { id: FoodSort; label: string }[] = [
  { id: 'popularity', label: 'Most popular' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name (A–Z)' },
];

@Injectable({ providedIn: 'root' })
export class FoodService {
  private readonly api = inject(FoodApi);

  search(query: FoodQuery): Observable<FoodItem[]> {
    return this.api.search(query);
  }

  getBySlug(slug: string): Observable<FoodItem> {
    return this.api.getBySlug(slug);
  }

  getByIds(ids: string[]): Observable<FoodItem[]> {
    if (!ids.length) {
      return of([]);
    }
    // Preserve the requested order (e.g. admin-defined menu order).
    return this.api.getByIds(ids).pipe(map((foods) => ids.map((id) => foods.find((f) => f.id === id)).filter((f): f is FoodItem => !!f)));
  }

  featured(limit = 8): Observable<FoodItem[]> {
    return this.api.search({ sort: 'popularity' }).pipe(map((foods) => foods.filter((f) => f.featured && f.available).slice(0, limit)));
  }

  related(food: FoodItem, limit = 4): Observable<FoodItem[]> {
    return this.api.search({ sort: 'popularity', availableOnly: true }).pipe(
      map((foods) => {
        const others = foods.filter((f) => f.id !== food.id);
        const sameCategory = others.filter((f) => f.categoryId === food.categoryId);
        const rest = others.filter((f) => f.categoryId !== food.categoryId && (f.mealType === food.mealType || f.mealType === 'BOTH'));
        return [...sameCategory, ...rest].slice(0, limit);
      }),
    );
  }

  create(request: FoodUpsertRequest): Observable<FoodItem> {
    return this.api.create(request);
  }

  update(id: string, request: FoodUpsertRequest): Observable<FoodItem> {
    return this.api.update(id, request);
  }

  setAvailability(id: string, available: boolean): Observable<FoodItem> {
    return this.api.setAvailability(id, available);
  }

  delete(id: string): Observable<void> {
    return this.api.delete(id);
  }

  priceBand(id: string): PriceBand {
    return PRICE_BANDS.find((b) => b.id === id) ?? PRICE_BANDS[0];
  }
}
