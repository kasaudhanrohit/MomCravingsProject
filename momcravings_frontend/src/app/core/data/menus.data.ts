import { DailyMenu, FoodItem, MealSlotConfig, Weekday } from '../models';
import { addDays, toIsoDate } from '../utils';
import { SEED_FOODS } from './foods.data';
import { SEED_SETTINGS } from './settings.data';

const WEEKDAYS: Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function slot(period: 'LUNCH' | 'DINNER', foods: FoodItem[], dayIndex: number): MealSlotConfig {
  const eligible = foods.filter((f) => f.mealType === period || f.mealType === 'BOTH');
  const mains = eligible.filter((f) => f.categoryId !== 'c-snacks');
  // Rotate two specials per day so the "Today's Special" section changes daily.
  const specials = [mains[dayIndex % mains.length], mains[(dayIndex + 3) % mains.length]].map((f) => f.id);
  const s = SEED_SETTINGS;
  return {
    enabled: true,
    foodIds: eligible.map((f) => f.id),
    specialFoodIds: [...new Set(specials)],
    cutoffTime: period === 'LUNCH' ? s.lunchCutoff : s.dinnerCutoff,
    serveFrom: period === 'LUNCH' ? s.lunchFrom : s.dinnerFrom,
    serveTo: period === 'LUNCH' ? s.lunchTo : s.dinnerTo,
  };
}

/** Menus from yesterday to two weeks ahead, generated relative to the first app run. */
export function seedMenus(today = new Date()): DailyMenu[] {
  const menus: DailyMenu[] = [];
  for (let offset = -1; offset <= 14; offset++) {
    const date = addDays(today, offset);
    if (!SEED_SETTINGS.workingDays.includes(WEEKDAYS[date.getDay()])) {
      continue;
    }
    const iso = toIsoDate(date);
    const dayIndex = date.getDate();
    menus.push({
      id: `m-${iso}`,
      date: iso,
      lunch: slot('LUNCH', SEED_FOODS, dayIndex),
      dinner: slot('DINNER', SEED_FOODS, dayIndex + 1),
      note: date.getDay() === 6 ? 'Saturday special: extra sweet with every thali!' : undefined,
    });
  }
  return menus;
}
