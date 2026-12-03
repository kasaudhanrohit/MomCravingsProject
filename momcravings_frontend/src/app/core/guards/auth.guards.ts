/**
 * UI-LEVEL GUARDS ONLY.
 * These guards decide which screens are shown; they are not a security boundary.
 * Anything in the browser can be bypassed, so the Spring Boot API must enforce
 * authentication and role-based authorization on every endpoint.
 */
import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';
import { UserRole } from '../models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** Requires any signed-in user; otherwise redirects to /login with a return URL. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.isLoggedIn() && auth.token()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Requires one of the given roles. Used for the whole /admin area via canMatch. */
export function roleGuard(...roles: UserRole[]): CanMatchFn {
  return (_route, segments) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn() || !auth.token()) {
      const returnUrl = '/' + segments.map((s) => s.path).join('/');
      return router.createUrlTree(['/login'], { queryParams: { returnUrl } });
    }
    if (auth.hasRole(...roles)) {
      return true;
    }
    inject(ToastService).warning('Access denied', 'You do not have permission to view that page.');
    return router.createUrlTree(['/']);
  };
}

export const adminGuard = roleGuard('ADMIN');

/** Keeps signed-in users away from login/register screens. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const user = auth.currentUser();
  return user ? inject(Router).createUrlTree([auth.homeFor(user)]) : true;
};
