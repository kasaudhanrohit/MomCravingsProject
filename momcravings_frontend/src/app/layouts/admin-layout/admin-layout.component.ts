import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ADMIN_NAV } from '../../core/constants';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';
import { LogoComponent } from '../../shared/components/logo.component';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LogoComponent, ClickOutsideDirective],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  host: { '(document:keydown.escape)': 'closeMenus()' },
})
export class AdminLayoutComponent {
  protected readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  protected readonly groups = ADMIN_NAV;
  protected readonly sidebarOpen = signal(false);
  protected readonly profileOpen = signal(false);
  protected readonly notificationsOpen = signal(false);
  protected readonly pageTitle = signal('Dashboard');
  protected readonly initials = computed(() =>
    (this.auth.currentUser()?.fullName ?? 'A')
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase(),
  );

  constructor() {
    this.pageTitle.set(this.resolveHeading());
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.pageTitle.set(this.resolveHeading());
        this.sidebarOpen.set(false);
        this.closeMenus();
      });
  }

  closeMenus(): void {
    this.profileOpen.set(false);
    this.notificationsOpen.set(false);
  }

  async logout(): Promise<void> {
    this.closeMenus();
    const ok = await this.confirm.confirm({ title: 'Log out?', message: 'You will be signed out of the admin dashboard.', confirmText: 'Log out' });
    if (ok) {
      this.auth.logout();
    }
  }

  private resolveHeading(): string {
    // Walk the router-state snapshot: ActivatedRoute children aren't populated yet while this layout is constructed.
    let snap: ActivatedRouteSnapshot | null = this.router.routerState.snapshot.root;
    let heading: string | undefined;
    while (snap) {
      heading = (snap.data['heading'] as string | undefined) ?? heading;
      snap = snap.firstChild;
    }
    return heading ?? 'Admin';
  }
}
