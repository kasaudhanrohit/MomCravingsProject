import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PastMenuSummary } from '../../../core/api/menu.api';
import { DailyMenu, FoodItem, IsoDate, MealPeriod, MealSlotConfig, Weekday } from '../../../core/models';
import { ConfirmService } from '../../../core/services/confirm.service';
import { FoodService } from '../../../core/services/food.service';
import { MenuService } from '../../../core/services/menu.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { Loadable, addDays, parseIsoDate, servedIn, toApiError, toIsoDate, todayIso } from '../../../core/utils';
import { DietIndicatorComponent } from '../../../shared/components/diet-indicator.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { ModalComponent } from '../../../shared/components/modal.component';
import { Time12Pipe } from '../../../shared/pipes/time12.pipe';
import { dayLabel } from '../../admin-shared';

const DAYS_SHOWN = 14;
/** "Delete past menus" choices: how many recent past days to keep. */
const KEEP_OPTIONS = [
  { days: 0, label: 'Delete all past menus' },
  { days: 7, label: 'Keep the last 7 days' },
  { days: 30, label: 'Keep the last 30 days' },
];
const WEEKDAYS: Weekday[] = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

interface DayCard {
  date: IsoDate;
  menu: DailyMenu | null;
  open: boolean;
  isToday: boolean;
}

interface MenuData {
  menus: DailyMenu[];
  foods: FoodItem[];
}

@Component({
  selector: 'app-admin-menus',
  imports: [FormsModule, LoaderComponent, ErrorStateComponent, ModalComponent, DietIndicatorComponent, Time12Pipe],
  templateUrl: './menus.component.html',
  styles: `
    .days { display: grid; gap: 14px; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }
    .day { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
    .day.is-today { border-color: var(--mc-primary); box-shadow: 0 0 0 1px var(--mc-primary); }
    .day.is-closed { background: #fbf9f7; }
    .day__head { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; }
    .day__meals { display: flex; flex-direction: column; gap: 4px; font-size: 0.85rem; color: var(--mc-muted); }
    .day__meals .bi { color: var(--mc-primary); margin-right: 4px; }
    .day__note { font-size: 0.8rem; font-style: italic; color: var(--mc-muted); margin: 0; }
    .day__foot { margin-top: auto; display: flex; gap: 6px; }
    .past { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 16px; }
    .past__info { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .past__info .bi { font-size: 1.3rem; color: var(--mc-muted); }
    .past__info p { margin: 0; }
    .past__actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .past__actions .select { min-height: 36px; padding-block: 5px; width: auto; }
    .ed { display: flex; flex-direction: column; gap: 18px; }
    .ed__meal { border: 1px solid var(--mc-border); border-radius: var(--mc-radius-md); padding: 14px; display: flex; flex-direction: column; gap: 12px; }
    .ed__meal-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .ed__meal-head h4 { margin: 0; font-size: 1rem; }
    .ed__times { display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .ed__times .input { min-height: 40px; padding-block: 7px; }
    .ed__dishes { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); max-height: 300px; overflow-y: auto; }
    .ed__dish { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 10px; border: 1px solid var(--mc-border); font-size: 0.86rem; }
    .ed__dish.is-on { border-color: var(--mc-primary); background: var(--mc-cream); }
    .ed__dish label { flex: 1; display: flex; align-items: center; gap: 8px; cursor: pointer; min-width: 0; }
    .ed__dish input { accent-color: var(--mc-primary); }
    .ed__star { border: 0; background: none; padding: 2px 4px; cursor: pointer; color: #c9bfb4; font-size: 1rem; }
    .ed__star.is-on { color: #e0a100; }
    .ed__star:disabled { cursor: default; opacity: 0.4; }
  `,
})
export class AdminMenusComponent {
  private readonly menuService = inject(MenuService);
  private readonly foodService = inject(FoodService);
  protected readonly settings = inject(SettingsService);
  private readonly toast = inject(ToastService);
  private readonly confirm = inject(ConfirmService);

  protected readonly start = signal(todayIso());
  protected readonly data = new Loadable<MenuData>({ menus: [], foods: [] });
  protected readonly editing = signal<DailyMenu | null>(null);
  protected readonly saving = signal(false);
  protected readonly periods: MealPeriod[] = ['LUNCH', 'DINNER'];

  protected readonly keepOptions = KEEP_OPTIONS;
  protected readonly past = signal<PastMenuSummary | null>(null);
  protected readonly keepDays = signal(0);
  protected readonly clearing = signal(false);

  protected readonly days = computed<DayCard[]>(() => {
    const workingDays = this.settings.settings().workingDays;
    const today = todayIso();
    return Array.from({ length: DAYS_SHOWN }, (_, i) => {
      const date = toIsoDate(addDays(parseIsoDate(this.start()), i));
      return {
        date,
        menu: this.data.data().menus.find((m) => m.date === date) ?? null,
        open: workingDays.includes(WEEKDAYS[parseIsoDate(date).getDay()]),
        isToday: date === today,
      };
    });
  });

  protected readonly rangeLabel = computed(() => {
    const days = this.days();
    return `${dayLabel(days[0].date)} – ${dayLabel(days[days.length - 1].date)}`;
  });

  constructor() {
    this.load();
    this.loadPast();
  }

  /** Past menus aren't used any more (orders keep their own copy of dishes and prices). */
  protected loadPast(): void {
    this.menuService.pastSummary().subscribe({
      next: (summary) => this.past.set(summary),
      error: () => this.past.set(null),
    });
  }

  protected async clearPast(): Promise<void> {
    const keep = this.keepDays();
    const before = toIsoDate(addDays(parseIsoDate(todayIso()), -keep));
    const ok = await this.confirm.confirm({
      title: 'Delete past menus?',
      message: keep
        ? `Custom menus dated before ${dayLabel(before)} are deleted for good. The last ${keep} days, today and upcoming menus stay. Orders and reports are not affected.`
        : 'Every custom menu before today is deleted for good. Today and upcoming menus stay. Orders and reports are not affected.',
      confirmText: 'Delete',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    this.clearing.set(true);
    this.menuService.deletePast(before).subscribe({
      next: (deleted) => {
        this.clearing.set(false);
        this.toast.success(deleted ? `${deleted} past ${deleted === 1 ? 'menu' : 'menus'} deleted` : 'Nothing to delete', keep ? `Kept the last ${keep} days` : undefined);
        this.loadPast();
        // The week on screen may include past days.
        if (this.start() < todayIso()) {
          this.load();
        }
      },
      error: (err: unknown) => {
        this.clearing.set(false);
        this.toast.error('Past menus not deleted', toApiError(err).detail);
      },
    });
  }

  protected load(): void {
    const from = this.start();
    const to = toIsoDate(addDays(parseIsoDate(from), DAYS_SHOWN - 1));
    this.data.load(() => forkJoin({ menus: this.menuService.list(from, to), foods: this.foodService.search({ sort: 'name' }) }));
  }

  protected shift(days: number): void {
    this.start.set(toIsoDate(addDays(parseIsoDate(this.start()), days)));
    this.load();
  }

  protected goToday(): void {
    this.start.set(todayIso());
    this.load();
  }

  protected day(iso: string): string {
    return dayLabel(iso);
  }

  protected slot(menu: DailyMenu, period: MealPeriod): MealSlotConfig {
    return period === 'LUNCH' ? menu.lunch : menu.dinner;
  }

  /** Dishes that can be served at this meal, available ones first. */
  protected dishesFor(period: MealPeriod): FoodItem[] {
    return this.data
      .data()
      .foods.filter((f) => servedIn(f.mealType, period))
      .sort((a, b) => Number(b.available) - Number(a.available) || a.name.localeCompare(b.name));
  }

  protected standardCount(period: MealPeriod): number {
    return this.dishesFor(period).length;
  }

  /** A new menu starts from the standard menu: every available dish, featured ones as specials. */
  protected edit(card: DayCard): void {
    if (card.menu) {
      this.editing.set(structuredClone(card.menu));
      return;
    }
    const s = this.settings.settings();
    const slotFor = (period: MealPeriod): MealSlotConfig => {
      const foods = this.dishesFor(period).filter((f) => f.available);
      return {
        enabled: true,
        foodIds: foods.map((f) => f.id),
        specialFoodIds: foods.filter((f) => f.featured).slice(0, 2).map((f) => f.id),
        cutoffTime: period === 'LUNCH' ? s.lunchCutoff : s.dinnerCutoff,
        serveFrom: period === 'LUNCH' ? s.lunchFrom : s.dinnerFrom,
        serveTo: period === 'LUNCH' ? s.lunchTo : s.dinnerTo,
      };
    };
    this.editing.set({ id: '', date: card.date, lunch: slotFor('LUNCH'), dinner: slotFor('DINNER'), note: '' });
  }

  protected update(period: MealPeriod, changes: Partial<MealSlotConfig>): void {
    this.editing.update((m) => {
      if (!m) {
        return m;
      }
      const key = period === 'LUNCH' ? 'lunch' : 'dinner';
      return { ...m, [key]: { ...m[key], ...changes } };
    });
  }

  protected setNote(note: string): void {
    this.editing.update((m) => (m ? { ...m, note } : m));
  }

  protected toggleDish(period: MealPeriod, foodId: string): void {
    const slot = this.slot(this.editing()!, period);
    const on = slot.foodIds.includes(foodId);
    this.update(period, {
      foodIds: on ? slot.foodIds.filter((id) => id !== foodId) : [...slot.foodIds, foodId],
      // A special must be on the menu.
      specialFoodIds: on ? slot.specialFoodIds.filter((id) => id !== foodId) : slot.specialFoodIds,
    });
  }

  protected toggleSpecial(period: MealPeriod, foodId: string): void {
    const slot = this.slot(this.editing()!, period);
    const on = slot.specialFoodIds.includes(foodId);
    this.update(period, { specialFoodIds: on ? slot.specialFoodIds.filter((id) => id !== foodId) : [...slot.specialFoodIds, foodId] });
  }

  protected selectAll(period: MealPeriod, on: boolean): void {
    this.update(period, on ? { foodIds: this.dishesFor(period).filter((f) => f.available).map((f) => f.id) } : { foodIds: [], specialFoodIds: [] });
  }

  protected problem(): string | null {
    const m = this.editing();
    if (!m) {
      return null;
    }
    for (const period of this.periods) {
      const s = this.slot(m, period);
      const name = period === 'LUNCH' ? 'Lunch' : 'Dinner';
      if (s.enabled && !s.foodIds.length) {
        return `${name} has no dishes. Tick some dishes or switch ${name.toLowerCase()} off.`;
      }
      if (!s.serveFrom || !s.serveTo || !s.cutoffTime) {
        return `Fill in all ${name.toLowerCase()} times.`;
      }
      if (s.serveTo <= s.serveFrom) {
        return `${name} must end after it starts.`;
      }
    }
    return null;
  }

  protected save(): void {
    const menu = this.editing();
    if (!menu || this.problem()) {
      return;
    }
    this.saving.set(true);
    this.menuService.save({ ...menu, note: menu.note?.trim() || undefined }).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.editing.set(null);
        this.data.data.update((d) => ({ ...d, menus: [...d.menus.filter((m) => m.date !== saved.date), saved] }));
        this.toast.success('Menu saved', dayLabel(saved.date));
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.toast.error('Menu not saved', toApiError(err).detail);
      },
    });
  }

  protected async reset(card: DayCard): Promise<void> {
    if (!card.menu) {
      return;
    }
    const ok = await this.confirm.confirm({
      title: `Use the standard menu on ${dayLabel(card.date)}?`,
      message: "This day's custom menu is removed. Customers will see every available dish for lunch and dinner.",
      confirmText: 'Remove custom menu',
      tone: 'danger',
    });
    if (!ok) {
      return;
    }
    const id = card.menu.id;
    this.menuService.delete(id).subscribe({
      next: () => {
        this.data.data.update((d) => ({ ...d, menus: d.menus.filter((m) => m.id !== id) }));
        this.toast.success('Back to the standard menu', dayLabel(card.date));
      },
      error: (err: unknown) => this.toast.error('Not removed', toApiError(err).detail),
    });
  }
}
