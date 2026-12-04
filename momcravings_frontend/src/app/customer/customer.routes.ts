import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '../core/guards/auth.guards';
import { plannedRoute } from '../shared/route-helpers';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Homemade Food & Tiffin Delivery in Noida',
    data: { description: "Homemade lunch boxes, dinner thalis and tiffin subscriptions in Noida. Fresh, hygienic home-style food made with Mom's love, for delivery or pickup." },
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'login',
    title: 'Login to Your Account',
    data: { noindex: true, description: 'Sign in to MomCravings to order homemade meals, track orders and manage your tiffin subscription.' },
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
  },

  {
    path: 'menu',
    title: 'Menu – Homemade Thalis, Lunch & Dinner Boxes',
    data: { description: 'Browse the MomCravings menu: veg and non-veg thalis, lunch and dinner boxes, rice bowls, roti-sabzi and snacks, with prices and ingredients for every dish.' },
    loadComponent: () => import('./pages/menu/menu.component').then((m) => m.MenuComponent),
  },
  {
    path: 'menu/:slug',
    // Replaced by the dish name and price once the dish loads (FoodDetailsComponent).
    title: 'Dish Details',
    data: { description: 'Homemade dish from MomCravings: ingredients, spice level, calories and price. Order fresh for lunch or dinner delivery in Noida.' },
    loadComponent: () => import('./pages/food-details/food-details.component').then((m) => m.FoodDetailsComponent),
  },
  {
    path: 'lunch',
    title: "Today's Lunch Menu – Homemade Thalis & Tiffins",
    data: { period: 'LUNCH', description: "Today's homemade lunch menu: thalis, lunch boxes and rice bowls delivered fresh for your afternoon. See the daily lunch specials and order cut-off time." },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'dinner',
    title: "Tonight's Dinner Menu – Homemade Thalis",
    data: { period: 'DINNER', description: "Tonight's homemade dinner menu: warm thalis, dinner boxes and comfort food just like home. See the daily dinner specials and order cut-off time." },
    loadComponent: () => import('./pages/meal-period/meal-period.component').then((m) => m.MealPeriodComponent),
  },
  {
    path: 'cart',
    title: 'Your Cart',
    data: { noindex: true, description: 'Review the homemade meals in your MomCravings cart, apply coupons and check delivery charges before checkout.' },
    loadComponent: () => import('./pages/cart/cart.component').then((m) => m.CartComponent),
  },
  {
    path: 'about',
    title: 'About Us – Our Home Kitchen Story',
    data: { description: 'The story behind MomCravings: a home kitchen in Noida cooking fresh, hygienic, mother-style Indian meals every day for students and working professionals.' },
    loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
  },
  {
    path: 'contact',
    title: 'Contact Us – Orders, Tiffins & Bulk Orders',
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
  plannedRoute('subscriptions', 'Tiffin Subscription Plans', 'Phase 4', {
    description: 'Weekly and monthly homemade tiffin subscription plans for lunch and dinner in Noida. Fresh, affordable, home-style meals every day.',
  }),
  plannedRoute('my-subscriptions', 'My Subscriptions', 'Phase 4', { canActivate: [authGuard] }),
];
