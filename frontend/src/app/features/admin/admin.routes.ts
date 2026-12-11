import { Routes } from '@angular/router';
import { adminGuard, signedOutGuard } from '../../core/guards/admin.guard';
import { AdminRootComponent } from './admin-root.component';
import { AdminShellComponent } from './components/admin-shell/admin-shell.component';

const loadPropertyForm = () =>
  import('./pages/property-form/property-form.component').then((m) => m.PropertyFormComponent);

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminRootComponent,
    title: 'Admin | Premium Squares',
    children: [
      {
        path: 'login',
        canActivate: [signedOutGuard],
        loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent)
      },
      {
        path: '',
        component: AdminShellComponent,
        canActivate: [adminGuard],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
          {
            path: 'dashboard',
            loadComponent: () => import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent)
          },
          {
            path: 'properties',
            loadComponent: () =>
              import('./pages/property-list/property-list.component').then((m) => m.PropertyListComponent)
          },
          { path: 'properties/new', loadComponent: loadPropertyForm },
          { path: 'properties/:id/edit', loadComponent: loadPropertyForm },
          {
            path: 'featured',
            loadComponent: () => import('./pages/featured/featured.component').then((m) => m.FeaturedComponent)
          },
          {
            path: 'enquiries',
            loadComponent: () => import('./pages/enquiries/enquiries.component').then((m) => m.EnquiriesComponent)
          },
          {
            path: 'site',
            loadComponent: () => import('./pages/site-content/site-content.component').then((m) => m.SiteContentComponent)
          },
          {
            path: 'settings',
            loadComponent: () => import('./pages/settings/settings.component').then((m) => m.SettingsComponent)
          },
          { path: '**', redirectTo: 'dashboard' }
        ]
      }
    ]
  }
];
