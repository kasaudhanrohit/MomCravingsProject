import { Routes } from '@angular/router';
import { authGuard, guestGuard } from '../core/guards/auth.guards';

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

  {
    path: 'register',
    title: 'Create Your Account',
    data: { noindex: true, description: 'Create a MomCravings account to order homemade meals in Noida, save delivery addresses and check out faster.' },
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'forgot-password',
    title: 'Forgot Password',
    data: { noindex: true, description: 'Reset the password for your MomCravings account.' },
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/forgot-password/forgot-password.component').then((m) => m.ForgotPasswordComponent),
  },
  {
    path: 'checkout',
    title: 'Checkout',
    data: { noindex: true, description: 'Choose delivery or pickup, a time slot and payment for your MomCravings order.' },
    canActivate: [authGuard],
    loadComponent: () => import('./pages/checkout/checkout.component').then((m) => m.CheckoutComponent),
  },
  {
    path: 'profile',
    title: 'My Profile',
    data: { noindex: true, description: 'Manage your MomCravings profile, password and saved delivery addresses.' },
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
  },

  {
    path: 'my-orders',
    title: 'My Orders',
    data: { noindex: true, description: 'Track your MomCravings orders and see your order history.' },
    canActivate: [authGuard],
    loadComponent: () => import('./pages/my-orders/my-orders.component').then((m) => m.MyOrdersComponent),
  },
  {
    path: 'my-orders/:id',
    // Replaced by the order number once it loads (page header).
    title: 'Order Details',
    data: { noindex: true, description: 'Status, items and delivery details of your MomCravings order.' },
    canActivate: [authGuard],
    loadComponent: () => import('./pages/order-details/order-details.component').then((m) => m.OrderDetailsComponent),
  },
  {
    path: 'subscriptions',
    title: 'Tiffin Subscription Plans – Weekly & Monthly',
    data: { description: 'Weekly and monthly homemade tiffin subscription plans for lunch and dinner in Noida. Fresh, affordable, home-style meals every working day with free delivery.' },
    loadComponent: () => import('./pages/subscriptions/subscriptions.component').then((m) => m.SubscriptionsComponent),
  },
  {
    path: 'my-subscriptions',
    title: 'My Subscriptions',
    data: { noindex: true, description: 'Manage your MomCravings tiffin subscription: upcoming meals, skip, pause or cancel.' },
    canActivate: [authGuard],
    loadComponent: () => import('./pages/my-subscriptions/my-subscriptions.component').then((m) => m.MySubscriptionsComponent),
  },
];
