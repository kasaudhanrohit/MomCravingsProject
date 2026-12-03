import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { FoodItem, FoodQuery, FoodUpsertRequest } from '../../models';
import { FoodApi } from '../food.api';
import { toHttpParams } from './http-params';

@Injectable()
export class HttpFoodApi extends FoodApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.foods;

  search(query: FoodQuery): Observable<FoodItem[]> {
    return this.http.get<FoodItem[]>(this.url, { params: toHttpParams(query) });
  }

  getBySlug(slug: string): Observable<FoodItem> {
    return this.http.get<FoodItem>(`${this.url}/slug/${encodeURIComponent(slug)}`);
  }

  getByIds(ids: string[]): Observable<FoodItem[]> {
    return this.http.get<FoodItem[]>(this.url, { params: toHttpParams({ ids }) });
  }

  create(request: FoodUpsertRequest): Observable<FoodItem> {
    return this.http.post<FoodItem>(this.url, request);
  }

  update(id: string, request: FoodUpsertRequest): Observable<FoodItem> {
    return this.http.put<FoodItem>(`${this.url}/${id}`, request);
  }

  setAvailability(id: string, available: boolean): Observable<FoodItem> {
    return this.http.patch<FoodItem>(`${this.url}/${id}/availability`, { available });
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
