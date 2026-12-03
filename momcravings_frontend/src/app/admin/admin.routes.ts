import { Routes } from '@angular/router';
import { plannedRoute } from '../shared/route-helpers';

const ADMIN_SCREENS: [path: string, heading: string][] = [
  ['dashboard', 'Dashboard'],
  ['foods', 'Food Management'],
  ['categories', 'Category Management'],
  ['menus', 'Daily Menu Management'],
  ['orders', 'Order Management'],
  ['subscriptions', 'Subscription Management'],
  ['customers', 'Customer Management'],
  ['payments', 'Payment Management'],
  ['delivery', 'Delivery & Pickup'],
  ['coupons', 'Coupons & Offers'],
  ['reports', 'Reports'],
  ['settings', 'Business Settings'],
];

/** Children of /admin. Access is restricted by adminGuard (UI-level only) in app.routes.ts. */
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  ...ADMIN_SCREENS.map(([path, heading]) => plannedRoute(path, heading, 'Phase 5', { back: '/admin/dashboard' })),
];
