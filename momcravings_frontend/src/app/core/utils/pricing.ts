import { BusinessSettings, Coupon, CouponValidationResult, FulfilmentType } from '../models';
import { todayIso } from './date';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/** Coupon rules shared by the mock backend and the cart. The real backend must re-check these. */
export function evaluateCoupon(coupon: Coupon | undefined, subtotal: number, today = todayIso()): CouponValidationResult {
  if (!coupon) {
    return { valid: false, message: 'This coupon code is not valid.', discount: 0 };
  }
  if (!coupon.active) {
    return { valid: false, message: 'This coupon is no longer active.', discount: 0, coupon };
  }
  if (coupon.expiryDate < today) {
    return { valid: false, message: 'This coupon has expired.', discount: 0, coupon };
  }
  if (subtotal < coupon.minOrderValue) {
    return {
      valid: false,
      message: `Add items worth ${inr(coupon.minOrderValue - subtotal)} more to use ${coupon.code} (min. order ${inr(coupon.minOrderValue)}).`,
      discount: 0,
      coupon,
    };
  }
  let discount = coupon.discountType === 'FLAT' ? coupon.value : Math.round((subtotal * coupon.value) / 100);
  // `!= null`, not `!== undefined`: a JSON null from the API would otherwise cap the discount at ₹0.
  if (coupon.maxDiscount != null) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, message: `${coupon.code} applied — you save ${inr(discount)}!`, discount, coupon };
}

export function deliveryChargeFor(settings: BusinessSettings, payableBeforeDelivery: number, fulfilment: FulfilmentType = 'DELIVERY'): number {
  if (fulfilment === 'PICKUP' || payableBeforeDelivery <= 0) {
    return 0;
  }
  return payableBeforeDelivery >= settings.freeDeliveryAbove ? 0 : settings.deliveryCharge;
}
