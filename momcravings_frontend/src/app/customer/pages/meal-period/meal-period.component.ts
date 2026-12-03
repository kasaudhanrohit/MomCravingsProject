import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IsoDate, MealPeriod } from '../../../core/models';
import { CategoryService } from '../../../core/services/category.service';
import { MenuService, PeriodMenuView } from '../../../core/services/menu.service';
import { SettingsService } from '../../../core/services/settings.service';
import { Loadable, addDays, toIsoDate } from '../../../core/utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { PageHeaderComponent } from '../../../shared/components/page-header.component';
import { InrPipe } from '../../../shared/pipes/inr.pipe';
import { Time12Pipe } from '../../../shared/pipes/time12.pipe';
import { FoodCardComponent } from '../../components/food-card/food-card.component';

interface DayTab {
  iso: IsoDate;
  label: string;
  sub: string;
}

const COPY: Record<MealPeriod, { title: string; subtitle: string; icon: string }> = {
  LUNCH: { title: 'Lunch Menu', subtitle: 'Wholesome thalis and tiffins for a happy afternoon.', icon: 'bi-sun' },
  DINNER: { title: 'Dinner Menu', subtitle: 'Warm, comforting dinners — just like home.', icon: 'bi-moon-stars' },
};

/** Shared page for /lunch and /dinner; `period` comes from route data. */
@Component({
  selector: 'app-meal-period',
  imports: [RouterLink, PageHeaderComponent, FoodCardComponent, LoaderComponent, ErrorStateComponent, EmptyStateComponent, InrPipe, Time12Pipe],
  templateUrl: './meal-period.component.html',
  styleUrl: './meal-period.component.scss',
})
export class MealPeriodComponent {
  readonly period = input.required<MealPeriod>();

  private readonly menus = inject(MenuService);
  protected readonly categories = inject(CategoryService);
  protected readonly settings = inject(SettingsService);

  protected readonly days: DayTab[] = this.buildDays();
  protected readonly selectedDate = signal<IsoDate>(this.days[0].iso);
  protected readonly view = new Loadable<PeriodMenuView | null>(null);

  protected readonly copy = computed(() => COPY[this.period()]);
  protected readonly otherPeriod = computed(() => (this.period() === 'LUNCH' ? { label: 'Dinner', link: '/dinner' } : { label: 'Lunch', link: '/lunch' }));
  protected readonly specialIds = computed(() => new Set(this.view.data()?.specials.map((f) => f.id) ?? []));
  protected readonly selectedDay = computed(() => this.days.find((d) => d.iso === this.selectedDate()));

  constructor() {
    this.categories.load().subscribe();
    effect(() => {
      const period = this.period();
      const date = this.selectedDate();
      untracked(() => this.view.load(() => this.menus.periodView(period, date)));
    });
  }

  private buildDays(): DayTab[] {
    const fmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    return Array.from({ length: 6 }, (_, i) => {
      const d = addDays(new Date(), i);
      const [weekday, ...rest] = fmt.format(d).replace(',', '').split(' ');
      return { iso: toIsoDate(d), label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : weekday, sub: rest.join(' ') };
    });
  }
}
