import { Routes } from '@angular/router';

export const rutasAdministracion: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./layout-administracion/layout-administracion').then((m) => m.LayoutAdministracion),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pagina-inicio-administracion/pagina-inicio-administracion').then(
            (m) => m.PaginaInicioAdministracion,
          ),
      },
      {
        path: 'assessments',
        loadComponent: () => import('./pagina-assessments/pagina-assessments').then((m) => m.PaginaAssessments),
      },
      {
        path: 'candidatos',
        loadComponent: () => import('./pagina-candidatos/pagina-candidatos').then((m) => m.PaginaCandidatos),
      },
      {
        path: 'candidatos/nuevo',
        loadComponent: () =>
          import('./pagina-nuevo-candidato/pagina-nuevo-candidato').then((m) => m.PaginaNuevoCandidato),
      },
    ],
  },
];
