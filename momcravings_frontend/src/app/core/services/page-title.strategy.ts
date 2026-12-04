import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { SeoService } from './seo.service';
import { SettingsService } from './settings.service';

const DEFAULT_DESCRIPTION =
  'Fresh homemade lunch boxes, dinner thalis and tiffin subscriptions in Noida, cooked daily with Mom\'s love. Order online for delivery or pickup.';

/**
 * Route `title` -> "<title> | MomCravings", plus default SEO tags for every navigation.
 * Route data may set `description` and `noindex: true`. Pages with dynamic content
 * (e.g. food details) call SeoService again once their data is loaded.
 */
@Injectable({ providedIn: 'root' })
export class PageTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly settings = inject(SettingsService);
  private readonly seo = inject(SeoService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const brand = this.settings.settings().businessName;
    const page = this.buildTitle(snapshot);
    const title = page ? `${page} | ${brand}` : `${brand} – ${this.settings.settings().tagline}`;
    this.title.setTitle(title);

    const data = deepestData(snapshot.root);
    this.seo.apply({
      title,
      description: (data['description'] as string | undefined) ?? DEFAULT_DESCRIPTION,
      path: snapshot.url,
      noindex: data['noindex'] === true,
    });
    this.seo.setJsonLd(null);
  }
}

/** Route data merged from root to leaf (children win). */
function deepestData(route: ActivatedRouteSnapshot): Record<string, unknown> {
  let data: Record<string, unknown> = {};
  for (let r: ActivatedRouteSnapshot | null = route; r; r = r.firstChild) {
    data = { ...data, ...r.data };
  }
  return data;
}
