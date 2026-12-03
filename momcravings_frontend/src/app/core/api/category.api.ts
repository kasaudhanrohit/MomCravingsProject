import { Observable } from 'rxjs';
import { Category, CategoryUpsertRequest } from '../models';

export abstract class CategoryApi {
  abstract list(): Observable<Category[]>;
  abstract create(request: CategoryUpsertRequest): Observable<Category>;
  abstract update(id: string, request: CategoryUpsertRequest): Observable<Category>;
  abstract delete(id: string): Observable<void>;
}
