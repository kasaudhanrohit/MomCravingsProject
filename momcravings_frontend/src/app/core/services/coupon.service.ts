import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CouponApi } from '../api/coupon.api';
import { Coupon, CouponUpsertRequest, CouponValidationResult } from '../models';

@Injectable({ providedIn: 'root' })
export class CouponService {
  private readonly api = inject(CouponApi);

  validate(code: string, subtotal: number): Observable<CouponValidationResult> {
    return this.api.validate(code, subtotal);
  }

  offers(): Observable<Coupon[]> {
    return this.api.listOffers();
  }

  list(): Observable<Coupon[]> {
    return this.api.list();
  }

  create(request: CouponUpsertRequest): Observable<Coupon> {
    return this.api.create(request);
  }

  update(id: string, request: CouponUpsertRequest): Observable<Coupon> {
    return this.api.update(id, request);
  }

  delete(id: string): Observable<void> {
    return this.api.delete(id);
  }
}
