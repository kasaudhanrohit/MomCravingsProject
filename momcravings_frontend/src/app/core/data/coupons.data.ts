import { Coupon } from '../models';

export const SEED_COUPONS: Coupon[] = [
  { id: 'cp-welcome50', code: 'WELCOME50', description: 'Flat ₹50 off on your order above ₹199', discountType: 'FLAT', value: 50, minOrderValue: 199, expiryDate: '2027-12-31', active: true },
  { id: 'cp-momlove10', code: 'MOMLOVE10', description: '10% off up to ₹60 on orders above ₹149', discountType: 'PERCENT', value: 10, maxDiscount: 60, minOrderValue: 149, expiryDate: '2027-06-30', active: true },
  { id: 'cp-thali20', code: 'THALI20', description: '20% off up to ₹80 on orders above ₹299', discountType: 'PERCENT', value: 20, maxDiscount: 80, minOrderValue: 299, expiryDate: '2027-03-31', active: true },
  { id: 'cp-festive100', code: 'FESTIVE100', description: 'Diwali special: flat ₹100 off above ₹499', discountType: 'FLAT', value: 100, minOrderValue: 499, expiryDate: '2026-11-15', active: true },
  { id: 'cp-summer15', code: 'SUMMER15', description: '15% off on summer combos', discountType: 'PERCENT', value: 15, maxDiscount: 50, minOrderValue: 149, expiryDate: '2027-05-31', active: false },
];
