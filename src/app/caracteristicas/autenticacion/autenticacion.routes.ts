import { Routes } from '@angular/router';

export const rutasAutenticacion: Routes = [
  {
    path: 'inicio-sesion',
    loadComponent: () =>
      import('./pagina-inicio-sesion/pagina-inicio-sesion').then((m) => m.PaginaInicioSesion),
  },
  {
    path: 'acceso-denegado',
    loadComponent: () =>
      import('./pagina-acceso-denegado/pagina-acceso-denegado').then((m) => m.PaginaAccesoDenegado),
  },
  { path: '', pathMatch: 'full', redirectTo: 'inicio-sesion' },
];
