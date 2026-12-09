import { Routes } from '@angular/router';

export const authenticationRoutes: Routes = [
  {
    path: 'inicio-sesion',
    loadComponent: () =>
      import('./login-page/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'acceso-denegado',
    loadComponent: () =>
      import('./access-denied-page/access-denied-page.component').then((m) => m.AccessDeniedPageComponent),
  },
  { path: '', pathMatch: 'full', redirectTo: 'inicio-sesion' },
];
