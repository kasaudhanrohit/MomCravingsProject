import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { MenuApi, PastMenuSummary } from '../api/menu.api';
import { BusinessSettings, DailyMenu, FoodItem, IsoDate, MealAvailability, MealPeriod, MealSlotConfig, Weekday } from '../models';
import { addDays, atTime, formatTime, parseIsoDate, toIsoDate, todayIso } from '../utils';
import { FoodService } from './food.service';
import { SettingsService } from './settings.service';

const WEEKDAYS: Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface PeriodMenuView {
  period: MealPeriod;
  date: IsoDate;
  menu: DailyMenu | null;
  /** True when no admin menu exists for the date and the standard menu is shown. */
  isStandardMenu: boolean;
  foods: FoodItem[];
  specials: FoodItem[];
  availability: MealAvailability;
  serveFrom: string;
  serveTo: string;
  note?: string;
}

export interface TodaySpecials {
  lunch: FoodItem[];
  dinner: FoodItem[];
  note?: string;
}

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly api = inject(MenuApi);
  private readonly foods = inject(FoodService);
  private readonly settings = inject(SettingsService);

  getByDate(date: IsoDate): Observable<DailyMenu | null> {
    return this.api.getByDate(date);
  }

  list(from: IsoDate, to: IsoDate): Observable<DailyMenu[]> {
    return this.api.list(from, to);
  }

  save(menu: DailyMenu): Observable<DailyMenu> {
    return this.api.save(menu);
  }

  delete(id: string): Observable<void> {
    return this.api.delete(id);
  }

  pastSummary(): Observable<PastMenuSummary> {
    return this.api.pastSummary();
  }

  deletePast(before: IsoDate): Observable<number> {
    return this.api.deletePast(before);
  }

  /** Everything the Lunch / Dinner pages need for one meal period on one date. */
  periodView(period: MealPeriod, date: IsoDate = todayIso()): Observable<PeriodMenuView> {
    return this.api.getByDate(date).pipe(
      switchMap((menu) => {
        const slot = menu ? this.slotOf(menu, period) : null;
        const foods$ = slot ? (slot.enabled ? this.foods.getByIds(slot.foodIds) : of([])) : this.foods.search({ mealType: period, sort: 'popularity' });
        return foods$.pipe(
          map((foods): PeriodMenuView => {
            const s = this.settings.settings();
            const specialIds = new Set(slot?.specialFoodIds ?? []);
            return {
              period,
              date,
              menu,
              isStandardMenu: !menu,
              foods,
              specials: slot ? foods.filter((f) => specialIds.has(f.id)) : foods.filter((f) => f.featured).slice(0, 2),
              availability: this.availability(period, date, menu, s),
              serveFrom: slot?.serveFrom ?? (period === 'LUNCH' ? s.lunchFrom : s.dinnerFrom),
              serveTo: slot?.serveTo ?? (period === 'LUNCH' ? s.lunchTo : s.dinnerTo),
              note: menu?.note,
            };
          }),
        );
      }),
    );
  }

  /** Lunch & dinner specials for the homepage; falls back to featured dishes. */
  todaySpecials(): Observable<TodaySpecials> {
    return forkJoin([this.periodView('LUNCH'), this.periodView('DINNER')]).pipe(
      map(([lunch, dinner]) => ({ lunch: lunch.specials, dinner: dinner.specials, note: lunch.note })),
    );
  }

  /** Ordering window rules for a meal on a given date. */
  availability(period: MealPeriod, date: IsoDate, menu: DailyMenu | null, settings: BusinessSettings, now = new Date()): MealAvailability {
    const label = period === 'LUNCH' ? 'lunch' : 'dinner';
    const slot = menu ? this.slotOf(menu, period) : null;
    const cutoffTime = slot?.cutoffTime ?? (period === 'LUNCH' ? settings.lunchCutoff : settings.dinnerCutoff);
    const day = parseIsoDate(date);
    const isToday = date === toIsoDate(now);

    if (!settings.workingDays.includes(WEEKDAYS[day.getDay()])) {
      return { period, open: false, cutoffTime, message: `Our kitchen is closed on ${DAY_NAMES[day.getDay()]}s. You can pre-order for ${this.nextWorkingDayLabel(settings, day)}.` };
    }
    if (slot && !slot.enabled) {
      return { period, open: false, cutoffTime, message: `We are not serving ${label} on this day. Please check the other meal or pre-order for another day.` };
    }
    if (isToday && now >= atTime(date, cutoffTime)) {
      return {
        period,
        open: false,
        cutoffTime,
        message: `Orders for today's ${label} closed at ${formatTime(cutoffTime)}. Add items to your cart to pre-order for ${this.nextWorkingDayLabel(settings, day)}.`,
      };
    }
    return {
      period,
      open: true,
      cutoffTime,
      message: isToday ? `Order before ${formatTime(cutoffTime)} to get it for today's ${label}.` : `Orders for this ${label} close at ${formatTime(cutoffTime)} on the day.`,
    };
  }

  private slotOf(menu: DailyMenu, period: MealPeriod): MealSlotConfig {
    return period === 'LUNCH' ? menu.lunch : menu.dinner;
  }

  private nextWorkingDayLabel(settings: BusinessSettings, from: Date): string {
    for (let i = 1; i <= 7; i++) {
      const d = addDays(from, i);
      if (settings.workingDays.includes(WEEKDAYS[d.getDay()])) {
        return i === 1 ? 'tomorrow' : DAY_NAMES[d.getDay()];
      }
    }
    return 'another day';
  }
}
