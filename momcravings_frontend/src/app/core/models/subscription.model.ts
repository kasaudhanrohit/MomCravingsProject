import { IsoDate, IsoDateTime } from './common.model';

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

export interface MealDelivery {
  date: IsoDate;
  period: 'LUNCH' | 'DINNER';
  status: 'SCHEDULED' | 'DELIVERED' | 'SKIPPED';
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
  amountPaid: number;
  pausedOn?: IsoDate;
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
