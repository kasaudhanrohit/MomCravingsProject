import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SettingsService } from '../../core/services/settings.service';

/** Brand assets cut from branding/momcravings-logo-original.png (transparent backgrounds). */
export const BRAND = {
  full: 'images/brand/logo-full.webp',
  wordmark: 'images/brand/logo-wordmark.webp',
  mark: 'images/brand/logo-mark.webp',
} as const;

export type LogoLayout = 'horizontal' | 'full' | 'mark';

/**
 * MomCravings logo.
 * - horizontal: pot icon + script wordmark (headers, sidebars)
 * - full: emblem + wordmark + tagline (large surfaces only)
 * - mark: pot icon alone
 * The artwork uses dark green and orange, so on dark surfaces set `onDark` to place it on a
 * cream panel, and never place it directly on the brand orange.
 */
@Component({
  selector: 'app-logo',
  imports: [RouterLink],
  template: `
    <a class="logo logo--{{ layout() }} logo--{{ size() }}" [class.logo--on-dark]="onDark()" [routerLink]="link()" [attr.aria-label]="name() + ' home'">
      @switch (layout()) {
        @case ('full') {
          <img class="logo__full" [src]="brand.full" [alt]="name() + ' – ' + tagline()" width="900" height="507" />
        }
        @case ('mark') {
          <img class="logo__mark" [src]="brand.mark" [alt]="name()" width="256" height="256" />
        }
        @default {
          <img class="logo__mark" [src]="brand.mark" alt="" width="256" height="256" />
          <img class="logo__word" [src]="brand.wordmark" [alt]="name()" width="520" height="120" />
        }
      }
    </a>
  `,
  styles: `
    .logo { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; flex-shrink: 0; line-height: 0; }
    .logo img { display: block; width: auto; }
    .logo--on-dark { background: var(--mc-cream); border-radius: 14px; padding: 6px 12px 6px 8px; }
    .logo--full.logo--on-dark { padding: 14px 18px; border-radius: 18px; }

    /* horizontal */
    .logo--md .logo__mark { height: 46px; }
    .logo--md .logo__word { height: 34px; }
    .logo--sm .logo__mark { height: 36px; }
    .logo--sm .logo__word { height: 26px; }
    .logo--lg .logo__mark { height: 60px; }
    .logo--lg .logo__word { height: 44px; }
    @media (max-width: 575.98px) {
      .logo--md .logo__mark { height: 38px; }
      .logo--md .logo__word { height: 28px; }
    }

    /* full */
    .logo--full.logo--sm .logo__full { width: 160px; }
    .logo--full.logo--md .logo__full { width: 220px; }
    .logo--full.logo--lg .logo__full { width: min(340px, 100%); }

    /* mark */
    .logo--mark.logo--sm .logo__mark { height: 32px; }
    .logo--mark.logo--md .logo__mark { height: 44px; }
    .logo--mark.logo--lg .logo__mark { height: 72px; }
  `,
})
export class LogoComponent {
  readonly layout = input<LogoLayout>('horizontal');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly onDark = input(false);
  readonly link = input('/');

  protected readonly brand = BRAND;
  private readonly settings = inject(SettingsService).settings;
  protected readonly name = computed(() => this.settings().businessName);
  protected readonly tagline = computed(() => this.settings().tagline);
}
