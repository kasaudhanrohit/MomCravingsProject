import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/auth.guards';

export const routes: Routes = [
  {
    path: 'admin',
    canMatch: [adminGuard],
    loadComponent: () => import('./layouts/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    loadComponent: () => import('./layouts/customer-layout/customer-layout.component').then((m) => m.CustomerLayoutComponent),
    children: [
      { path: '', loadChildren: () => import('./customer/customer.routes').then((m) => m.CUSTOMER_ROUTES) },
      {
        path: '**',
        title: 'Page not found',
        data: { noindex: true },
        loadComponent: () => import('./shared/components/not-found.component').then((m) => m.NotFoundComponent),
      },
    ],
  },
];
