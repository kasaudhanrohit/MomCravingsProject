import { FoodItem, FoodQuery } from '../models';

/** Filtering/sorting used by the mock backend; mirrors the query params of GET /foods. */
export function applyFoodQuery(foods: FoodItem[], q: FoodQuery): FoodItem[] {
  const term = q.search?.trim().toLowerCase() ?? '';
  const result = foods.filter(
    (f) =>
      (!term || f.name.toLowerCase().includes(term) || f.description.toLowerCase().includes(term) || f.ingredients.some((i) => i.toLowerCase().includes(term))) &&
      (!q.categoryId || f.categoryId === q.categoryId) &&
      (!q.mealType || q.mealType === 'BOTH' || f.mealType === q.mealType || f.mealType === 'BOTH') &&
      (!q.dietType || f.dietType === q.dietType) &&
      (q.minPrice === undefined || f.price >= q.minPrice) &&
      (q.maxPrice === undefined || f.price <= q.maxPrice) &&
      (!q.availableOnly || f.available),
  );
  const sorters: Record<NonNullable<FoodQuery['sort']>, (a: FoodItem, b: FoodItem) => number> = {
    popularity: (a, b) => b.popularity - a.popularity,
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return result.sort(sorters[q.sort ?? 'popularity']);
}
