import { Observable } from 'rxjs';
import { FoodItem, FoodQuery, FoodUpsertRequest } from '../models';

export abstract class FoodApi {
  abstract search(query: FoodQuery): Observable<FoodItem[]>;
  abstract getBySlug(slug: string): Observable<FoodItem>;
  abstract getByIds(ids: string[]): Observable<FoodItem[]>;
  abstract create(request: FoodUpsertRequest): Observable<FoodItem>;
  abstract update(id: string, request: FoodUpsertRequest): Observable<FoodItem>;
  abstract setAvailability(id: string, available: boolean): Observable<FoodItem>;
  abstract delete(id: string): Observable<void>;
}
