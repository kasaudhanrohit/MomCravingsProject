import { IsoDate, MealPeriod, TimeOfDay } from './common.model';

export interface MealSlotConfig {
  enabled: boolean;
  foodIds: string[];
  specialFoodIds: string[];
  /** Orders for this meal close at this time on the menu date. */
  cutoffTime: TimeOfDay;
  serveFrom: TimeOfDay;
  serveTo: TimeOfDay;
}

export interface DailyMenu {
  id: string;
  date: IsoDate;
  lunch: MealSlotConfig;
  dinner: MealSlotConfig;
  note?: string;
}

export interface MealAvailability {
  period: MealPeriod;
  open: boolean;
  cutoffTime: TimeOfDay;
  message: string;
}
