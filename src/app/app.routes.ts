import { Routes } from '@angular/router';
import { rolGuard } from './nucleo/guardas';
import { Rol } from './nucleo/roles';

export const routes: Routes = [
  {
    path: 'administracion',
    canActivate: [rolGuard(Rol.Administrador)],
    loadChildren: () =>
      import('./caracteristicas/administracion/administracion.routes').then((m) => m.rutasAdministracion),
  },
  {
    path: 'presentacion',
    canActivate: [rolGuard(Rol.Candidato)],
    loadChildren: () =>
      import('./caracteristicas/presentacion/presentacion.routes').then((m) => m.rutasPresentacion),
  },
  {
    path: '',
    loadChildren: () =>
      import('./caracteristicas/autenticacion/autenticacion.routes').then((m) => m.rutasAutenticacion),
  },
  { path: '**', redirectTo: 'inicio-sesion' },
];
