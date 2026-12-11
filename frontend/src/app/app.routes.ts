import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layouts/public-layout.component';

const loadPlaceholder = () =>
  import('./features/placeholder/placeholder.component').then((m) => m.PlaceholderComponent);

export const routes: Routes = [
  // The admin portal is a separate, lazily loaded area with its own frame.
  // Visitors to the public site never download it.
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES)
  },

  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent)
      },
      {
        path: 'properties',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/properties/properties-page.component').then((m) => m.PropertiesPageComponent)
      },

      {
        path: 'properties/:slug',
        loadComponent: () =>
          import('./features/property-details/property-details.component').then((m) => m.PropertyDetailsComponent)
      },
      {
        path: 'compare',
        loadComponent: () => import('./features/compare/compare-page.component').then((m) => m.ComparePageComponent)
      },
      {
        path: 'contact',
        loadComponent: () => import('./features/contact/contact-page.component').then((m) => m.ContactPageComponent)
      },

      // The legal pages need wording from the business. Until it is
      // supplied they render a holding page so the links never dead-end.
      { path: 'privacy', loadComponent: loadPlaceholder, data: { heading: 'Privacy Policy' } },
      { path: 'terms', loadComponent: loadPlaceholder, data: { heading: 'Terms' } }
    ]
  },

  { path: '**', redirectTo: '' }
];
