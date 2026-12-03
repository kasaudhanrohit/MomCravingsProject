import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '../core/guards/auth.guards';
import { plannedRoute } from '../shared/route-helpers';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: "Homemade Happiness, Delivered Fresh",
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    title: 'Login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },

  {
    path: 'menu',
    title: 'Our Menu',
    loadComponent: () => import('./pages/menu/menu.component').then((m) => m.MenuComponent),
  },
  {
    path: 'menu/:slug',
    title: 'Food Details',
    loadComponent: () => import('./pages/food-details/food-details.component').then((m) => m.FoodDetailsComponent),
  },
  {
    path: 'lunch',
    title: 'Lunch Menu',
    data: { period: 'LUNCH' },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'dinner',
    title: 'Dinner Menu',
    data: { period: 'DINNER' },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'cart',
    title: 'Your Cart',
    loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent),
  },
  {
    path: 'about',
    title: 'About Us',
    loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
  },
  {
    path: 'contact',
    title: 'Contact Us',
    loadComponent: () => import('./pages/contact/contact.component').then((m) => m.ContactComponent),
  },

  // Phase 3
  plannedRoute('register', 'Create Account', 'Phase 3', { canActivate: [guestGuard] }),
  plannedRoute('forgot-password', 'Forgot Password', 'Phase 3', { canActivate: [guestGuard] }),
  plannedRoute('checkout', 'Checkout', 'Phase 3', { canActivate: [authGuard] }),
  plannedRoute('profile', 'My Profile', 'Phase 3', { canActivate: [authGuard] }),

  // Phase 4
  plannedRoute('my-orders', 'My Orders', 'Phase 4', { canActivate: [authGuard] }),
  plannedRoute('my-orders/:id', 'Order Details', 'Phase 4', { canActivate: [authGuard] }),
  plannedRoute('subscriptions', 'Tiffin Subscription Plans', 'Phase 4'),
  plannedRoute('my-subscriptions', 'My Subscriptions', 'Phase 4', { canActivate: [authGuard] }),
];
