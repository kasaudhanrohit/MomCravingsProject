import { Routes } from '@angular/router';

/** Children of /admin. Access is restricted by adminGuard (UI-level only) in app.routes.ts; the API checks the ADMIN role. */
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    data: { heading: 'Dashboard' },
    loadComponent: () => import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'orders',
    title: 'Orders',
    data: { heading: 'Order Management' },
    loadComponent: () => import('./pages/orders/orders.component').then((m) => m.AdminOrdersComponent),
  },
  {
    path: 'foods',
    title: 'Foods',
    data: { heading: 'Food Management' },
    loadComponent: () => import('./pages/foods/foods.component').then((m) => m.AdminFoodsComponent),
  },
  {
    path: 'categories',
    title: 'Categories',
    data: { heading: 'Category Management' },
    loadComponent: () => import('./pages/categories/categories.component').then((m) => m.AdminCategoriesComponent),
  },
  {
    path: 'menus',
    title: 'Daily Menus',
    data: { heading: 'Daily Menu Management' },
    loadComponent: () => import('./pages/menus/menus.component').then((m) => m.AdminMenusComponent),
  },
  {
    path: 'coupons',
    title: 'Coupons',
    data: { heading: 'Coupons & Offers' },
    loadComponent: () => import('./pages/coupons/coupons.component').then((m) => m.AdminCouponsComponent),
  },
  {
    path: 'subscriptions',
    title: 'Subscriptions',
    data: { heading: 'Subscription Management' },
    loadComponent: () => import('./pages/subscriptions/subscriptions.component').then((m) => m.AdminSubscriptionsComponent),
  },
  {
    path: 'customers',
    title: 'Customers',
    data: { heading: 'Customer Management' },
    loadComponent: () => import('./pages/customers/customers.component').then((m) => m.AdminCustomersComponent),
  },
  {
    path: 'payments',
    title: 'Payments',
    data: { heading: 'Payment Management' },
    loadComponent: () => import('./pages/payments/payments.component').then((m) => m.AdminPaymentsComponent),
  },
  {
    path: 'delivery',
    title: 'Delivery & Pickup',
    data: { heading: 'Delivery & Pickup' },
    loadComponent: () => import('./pages/delivery/delivery.component').then((m) => m.AdminDeliveryComponent),
  },
  {
    path: 'reports',
    title: 'Reports',
    data: { heading: 'Reports' },
    loadComponent: () => import('./pages/reports/reports.component').then((m) => m.AdminReportsComponent),
  },
  {
    path: 'enquiries',
    title: 'Enquiries',
    data: { heading: 'Customer Enquiries' },
    loadComponent: () => import('./pages/enquiries/enquiries.component').then((m) => m.AdminEnquiriesComponent),
  },
  {
    path: 'settings',
    title: 'Business Settings',
    data: { heading: 'Business Settings' },
    loadComponent: () => import('./pages/settings/settings.component').then((m) => m.AdminSettingsComponent),
  },
  { path: '**', redirectTo: 'dashboard' },
];
