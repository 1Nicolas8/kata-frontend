import { Routes } from '@angular/router';
import { rolGuard } from './core/guards';
import { Rol } from './core/roles';

export const routes: Routes = [
  {
    path: 'administracion',
    canActivate: [rolGuard(Rol.Administrador)],
    loadChildren: () =>
      import('./features/administration/administration.routes').then((m) => m.administrationRoutes),
  },
  {
    path: 'presentacion',
    canActivate: [rolGuard(Rol.Candidato)],
    loadChildren: () =>
      import('./features/presentation/presentation.routes').then((m) => m.presentationRoutes),
  },
  {
    path: '',
    loadChildren: () =>
      import('./features/authentication/authentication.routes').then((m) => m.authenticationRoutes),
  },
  { path: '**', redirectTo: 'inicio-sesion' },
];
