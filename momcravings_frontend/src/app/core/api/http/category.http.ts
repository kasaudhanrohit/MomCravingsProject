import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { Category, CategoryUpsertRequest } from '../../models';
import { CategoryApi } from '../category.api';

@Injectable()
export class HttpCategoryApi extends CategoryApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.categories;

  list(): Observable<Category[]> {
    return this.http.get<Category[]>(this.url);
  }

  create(request: CategoryUpsertRequest): Observable<Category> {
    return this.http.post<Category>(this.url, request);
  }

  update(id: string, request: CategoryUpsertRequest): Observable<Category> {
    return this.http.put<Category>(`${this.url}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
