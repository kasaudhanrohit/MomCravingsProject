import { IsoDate } from './common.model';

export type DiscountType = 'PERCENT' | 'FLAT';

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: DiscountType;
  /** Percentage (0-100) for PERCENT, rupees for FLAT. */
  value: number;
  maxDiscount?: number;
  minOrderValue: number;
  expiryDate: IsoDate;
  active: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  message: string;
  discount: number;
  coupon?: Coupon;
}

export type CouponUpsertRequest = Omit<Coupon, 'id'>;
