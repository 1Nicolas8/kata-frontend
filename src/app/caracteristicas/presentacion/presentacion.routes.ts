import { Routes } from '@angular/router';

export const rutasPresentacion: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pagina-presentacion/pagina-presentacion').then((m) => m.PaginaPresentacion),
  },
];
