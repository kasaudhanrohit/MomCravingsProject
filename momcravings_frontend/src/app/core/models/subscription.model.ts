import { Address, IsoDate, IsoDateTime, MealPeriod } from './common.model';
import { CodPaymentStatus } from './payment.model';

export type PlanMealType = 'LUNCH' | 'DINNER' | 'LUNCH_DINNER';
export type PlanDuration = 'WEEKLY' | 'MONTHLY';
export type SubscriptionStatus = 'PENDING' | 'ACTIVE' | 'PAUSED' | 'EXPIRED' | 'CANCELLED';

export interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  mealType: PlanMealType;
  duration: PlanDuration;
  validityDays: number;
  totalMeals: number;
  price: number;
  mrp?: number;
  benefits: string[];
  popular: boolean;
  active: boolean;
}

export type MealDeliveryStatus = 'SCHEDULED' | 'DELIVERED' | 'SKIPPED';

/** One meal of a subscription. A SCHEDULED meal counts as DELIVERED once its meal window has ended. */
export interface MealDelivery {
  date: IsoDate;
  period: MealPeriod;
  status: MealDeliveryStatus;
}

export interface CustomerSubscription {
  id: string;
  subscriptionNumber: string;
  customerId: string;
  customerName: string;
  planId: string;
  planName: string;
  mealType: PlanMealType;
  startDate: IsoDate;
  endDate: IsoDate;
  totalMeals: number;
  mealsConsumed: number;
  status: SubscriptionStatus;
  /** Plan price at purchase; paid on delivery (cash / UPI) while online payment isn't available. */
  amountPaid: number;
  paymentMethod: 'ONLINE' | 'COD';
  /** The plan price is collected with the first meal; the kitchen marks it collected. */
  paymentStatus: CodPaymentStatus;
  deliveryAddress: Address;
  pausedOn?: IsoDate;
  /** In date order; lunch before dinner on the same day. */
  schedule: MealDelivery[];
  createdAt: IsoDateTime;
}

export type SubscriptionPlanUpsertRequest = Omit<SubscriptionPlan, 'id'>;

export interface SubscribeRequest {
  planId: string;
  startDate: IsoDate;
  addressId: string;
  paymentMethod: 'ONLINE' | 'COD';
}

export interface SkipMealRequest {
  date: IsoDate;
  period: MealPeriod;
}
