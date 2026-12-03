import { Observable } from 'rxjs';
import { Coupon, CouponUpsertRequest, CouponValidationResult } from '../models';

export abstract class CouponApi {
  abstract validate(code: string, subtotal: number): Observable<CouponValidationResult>;
  /** Active, unexpired coupons shown to customers as offers. */
  abstract listOffers(): Observable<Coupon[]>;
  abstract list(): Observable<Coupon[]>;
  abstract create(request: CouponUpsertRequest): Observable<Coupon>;
  abstract update(id: string, request: CouponUpsertRequest): Observable<Coupon>;
  abstract delete(id: string): Observable<void>;
}
