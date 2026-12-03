import { MealType } from '../models';

export const MEAL_TYPE_LABEL: Record<MealType, string> = {
  LUNCH: 'Lunch',
  DINNER: 'Dinner',
  BOTH: 'Lunch & Dinner',
};

export const SPICE_LABEL = ['Not spicy', 'Mild', 'Medium', 'Spicy'] as const;
