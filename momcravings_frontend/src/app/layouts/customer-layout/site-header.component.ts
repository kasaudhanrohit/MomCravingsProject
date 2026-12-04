import { Component, DOCUMENT, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { ACCOUNT_NAV, CUSTOMER_NAV } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, LogoComponent, ClickOutsideDirective],
  templateUrl: './site-header.component.html',
  styleUrl: './site-header.component.scss',
  host: { '(document:keydown.escape)': 'closeAll()' },
})
export class SiteHeaderComponent {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly doc = inject(DOCUMENT);
  protected readonly nav = CUSTOMER_NAV;
  protected readonly accountNav = ACCOUNT_NAV;

  protected readonly drawerOpen = signal(false);
  protected readonly accountOpen = signal(false);
  protected readonly cartBadge = computed(() => (this.cart.itemCount() > 99 ? '99+' : String(this.cart.itemCount())));
  protected readonly initials = computed(() =>
    (this.auth.currentUser()?.fullName ?? '')
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  constructor() {
    // Close menus whenever navigation completes.
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.closeAll());
  }

  toggleDrawer(): void {
    this.drawerOpen.update((v) => !v);
    this.doc.body.style.overflow = this.drawerOpen() ? 'hidden' : '';
  }

  closeAll(): void {
    this.drawerOpen.set(false);
    this.accountOpen.set(false);
    this.doc.body.style.overflow = '';
  }

  logout(): void {
    this.closeAll();
    this.auth.logout();
  }
}
