import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { API } from '../../constants';
import { Coupon, CouponUpsertRequest, CouponValidationResult } from '../../models';
import { CouponApi } from '../coupon.api';

@Injectable()
export class HttpCouponApi extends CouponApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiBaseUrl + API.coupons;

  validate(code: string, subtotal: number): Observable<CouponValidationResult> {
    return this.http.post<CouponValidationResult>(`${this.url}/validate`, { code, subtotal });
  }

  listOffers(): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(`${this.url}/offers`);
  }

  list(): Observable<Coupon[]> {
    return this.http.get<Coupon[]>(this.url);
  }

  create(request: CouponUpsertRequest): Observable<Coupon> {
    return this.http.post<Coupon>(this.url, request);
  }

  update(id: string, request: CouponUpsertRequest): Observable<Coupon> {
    return this.http.put<Coupon>(`${this.url}/${id}`, request);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
