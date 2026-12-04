import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { HOW_IT_WORKS, TESTIMONIALS, WHY_CHOOSE } from '../../../core/data/site-content';
import { BusinessSettings, FoodItem, PlanDuration, SubscriptionPlan } from '../../../core/models';
import { DEFAULT_SEO_IMAGE, SeoService } from '../../../core/services/seo.service';
import { CategoryService } from '../../../core/services/category.service';
import { FoodService } from '../../../core/services/food.service';
import { MenuService, TodaySpecials } from '../../../core/services/menu.service';
import { SettingsService } from '../../../core/services/settings.service';
import { SubscriptionService } from '../../../core/services/subscription.service';
import { Loadable } from '../../../core/utils';
import { ErrorStateComponent } from '../../../shared/components/error-state.component';
import { LoaderComponent } from '../../../shared/components/loader.component';
import { Time12Pipe } from '../../../shared/pipes/time12.pipe';
import { ImgFallbackDirective } from '../../../shared/directives/img-fallback.directive';
import { FoodCardComponent } from '../../components/food-card/food-card.component';
import { PlanCardComponent } from '../../components/plan-card/plan-card.component';

const DAY_NAMES: Record<string, string> = {
  MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday',
};

@Component({
  selector: 'app-home',
  imports: [RouterLink, FoodCardComponent, PlanCardComponent, LoaderComponent, ErrorStateComponent, ImgFallbackDirective, Time12Pipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  protected readonly settings = inject(SettingsService);
  protected readonly categories = inject(CategoryService);
  private readonly foods = inject(FoodService);
  private readonly menus = inject(MenuService);
  private readonly subscriptions = inject(SubscriptionService);
  private readonly seo = inject(SeoService);

  protected readonly whyChoose = WHY_CHOOSE;
  protected readonly steps = HOW_IT_WORKS;
  protected readonly testimonials = TESTIMONIALS;

  protected readonly featured = new Loadable<FoodItem[]>([]);
  protected readonly specials = new Loadable<TodaySpecials>({ lunch: [], dinner: [] });
  protected readonly plans = new Loadable<SubscriptionPlan[]>([]);
  protected readonly planDuration = signal<PlanDuration>('MONTHLY');

  protected readonly specialBlocks = computed(() => [
    { title: 'Lunch', icon: 'bi-sun', link: '/lunch', window: this.settings.lunchWindow(), items: this.specials.data().lunch },
    { title: 'Dinner', icon: 'bi-moon-stars', link: '/dinner', window: this.settings.dinnerWindow(), items: this.specials.data().dinner },
  ]);

  constructor() {
    this.loadFeatured();
    this.specials.load(() => this.menus.todaySpecials());
    this.loadPlans();
    // Runs after the router's title strategy has reset the page's structured data.
    effect(() => {
      const s = this.settings.settings();
      untracked(() => this.applyStructuredData(s));
    });
  }

  /** Local-business data so search engines can show address, phone and hours. */
  private applyStructuredData(s: BusinessSettings): void {
    const seo = this.seo;
    const days = s.workingDays.map((d) => DAY_NAMES[d]).filter(Boolean);
    seo.setJsonLd({
      '@context': 'https://schema.org',
      '@type': 'Restaurant',
      name: s.businessName,
      slogan: s.tagline,
      url: seo.absoluteUrl('/'),
      logo: seo.absoluteUrl(s.logoUrl),
      image: seo.absoluteUrl(DEFAULT_SEO_IMAGE),
      telephone: s.contactNumber,
      email: s.email,
      servesCuisine: ['Indian', 'North Indian', 'Home-style'],
      priceRange: '₹₹',
      hasMenu: seo.absoluteUrl('/menu'),
      acceptsReservations: false,
      address: { '@type': 'PostalAddress', streetAddress: s.address, addressCountry: 'IN' },
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: s.lunchFrom, closes: s.lunchTo },
        { '@type': 'OpeningHoursSpecification', dayOfWeek: days, opens: s.dinnerFrom, closes: s.dinnerTo },
      ],
    });
  }

  loadFeatured(): void {
    // Categories are loaded alongside so cards can show category names.
    this.featured.load(() => forkJoin([this.foods.featured(8), this.categories.load()]).pipe(map(([foods]) => foods)));
  }

  showPlans(duration: PlanDuration): void {
    this.planDuration.set(duration);
    this.loadPlans();
  }

  loadPlans(): void {
    this.plans.load(() => this.subscriptions.activePlans(this.planDuration()));
  }

  stars(n: number): number[] {
    return Array.from({ length: 5 }, (_, i) => (i < n ? 1 : 0));
  }
}
