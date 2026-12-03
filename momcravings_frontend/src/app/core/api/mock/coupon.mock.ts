import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { STORAGE_KEYS } from '../../constants';
import { SEED_COUPONS } from '../../data/coupons.data';
import { Coupon, CouponUpsertRequest, CouponValidationResult } from '../../models';
import { StorageService } from '../../services/storage.service';
import { evaluateCoupon, newId, todayIso } from '../../utils';
import { CouponApi } from '../coupon.api';
import { MockCollection, apiError, mockCall } from './mock-backend';

@Injectable()
export class MockCouponApi extends CouponApi {
  private readonly coupons = new MockCollection<Coupon>(inject(StorageService), STORAGE_KEYS.coupons, () => SEED_COUPONS);

  validate(code: string, subtotal: number): Observable<CouponValidationResult> {
    return mockCall(() => {
      const coupon = this.coupons.all().find((c) => c.code === code.trim().toUpperCase());
      return evaluateCoupon(coupon, subtotal);
    });
  }

  listOffers(): Observable<Coupon[]> {
    return mockCall(() => {
      const today = todayIso();
      return this.coupons.all().filter((c) => c.active && c.expiryDate >= today).sort((a, b) => a.minOrderValue - b.minOrderValue);
    });
  }

  list(): Observable<Coupon[]> {
    return mockCall(() => this.coupons.all());
  }

  create(request: CouponUpsertRequest): Observable<Coupon> {
    return mockCall(() => {
      this.assertUniqueCode(request.code);
      return this.coupons.insert({ ...request, code: request.code.toUpperCase(), id: newId('cp-') });
    });
  }

  update(id: string, request: CouponUpsertRequest): Observable<Coupon> {
    return mockCall(() => {
      this.assertUniqueCode(request.code, id);
      return this.coupons.update(id, { ...request, code: request.code.toUpperCase() }, 'Coupon');
    });
  }

  delete(id: string): Observable<void> {
    return mockCall(() => this.coupons.remove(id, 'Coupon'));
  }

  private assertUniqueCode(code: string, ignoreId?: string): void {
    if (this.coupons.all().some((c) => c.code === code.toUpperCase() && c.id !== ignoreId)) {
      throw apiError(409, 'A coupon with this code already exists.', 'Duplicate coupon', { code: 'Already exists' });
    }
  }
}
