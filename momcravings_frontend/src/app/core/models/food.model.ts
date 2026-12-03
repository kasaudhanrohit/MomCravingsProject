import { DietType, IsoDateTime, MealType } from './common.model';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
}

export interface FoodItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  mealType: MealType;
  dietType: DietType;
  price: number;
  /** Optional strike-through price for offers. */
  mrp?: number;
  imageUrl: string;
  gallery: string[];
  ingredients: string[];
  /** Free-form dietary notes, e.g. "Contains dairy", "No onion-garlic". */
  dietaryInfo: string[];
  calories?: number;
  spiceLevel: 0 | 1 | 2 | 3;
  available: boolean;
  featured: boolean;
  /** Used for "sort by popularity". */
  popularity: number;
  rating: number;
  ratingCount: number;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}

export type FoodSort = 'popularity' | 'price-asc' | 'price-desc' | 'name';

export interface FoodQuery {
  search?: string;
  categoryId?: string;
  mealType?: MealType;
  dietType?: DietType;
  minPrice?: number;
  maxPrice?: number;
  availableOnly?: boolean;
  sort?: FoodSort;
}

export type FoodUpsertRequest = Omit<FoodItem, 'id' | 'slug' | 'createdAt' | 'updatedAt' | 'popularity' | 'rating' | 'ratingCount'>;
export type CategoryUpsertRequest = Omit<Category, 'id' | 'slug'>;
