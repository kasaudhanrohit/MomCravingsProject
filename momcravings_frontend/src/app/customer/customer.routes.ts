import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '../core/guards/auth.guards';
import { plannedRoute } from '../shared/route-helpers';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: "Homemade Happiness, Delivered Fresh",
    data: { description: "Homemade lunch boxes, dinner thalis and tiffin subscriptions in Noida. Fresh, hygienic, home-style Indian food made with Mom's love — order for delivery or pickup." },
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    title: 'Login',
    data: { noindex: true },
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },

  {
    path: 'menu',
    title: 'Our Menu',
    data: { description: 'Browse the full MomCravings menu: veg and non-veg thalis, lunch boxes, dinner boxes, rice bowls, roti-sabzi and snacks. Prices, ingredients and spice levels for every dish.' },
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
    data: { period: 'LUNCH', description: "Today's homemade lunch menu: thalis, lunch boxes and rice bowls delivered fresh for your afternoon. See the daily lunch specials and order cut-off time." },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'dinner',
    title: 'Dinner Menu',
    data: { period: 'DINNER', description: "Tonight's homemade dinner menu: warm thalis, dinner boxes and comfort food just like home. See the daily dinner specials and order cut-off time." },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'cart',
    title: 'Your Cart',
    data: { noindex: true },
    loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent),
  },
  {
    path: 'about',
    title: 'About Us',
    data: { description: 'The story behind MomCravings: a home kitchen in Noida cooking fresh, hygienic, mother-style Indian meals every day for students and working professionals.' },
    loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
  },
  {
    path: 'contact',
    title: 'Contact Us',
    data: { description: 'Contact MomCravings for orders, tiffin subscriptions, bulk and party orders. Call, WhatsApp or visit our kitchen in Sector 63, Noida.' },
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
