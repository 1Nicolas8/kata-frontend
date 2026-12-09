import { Routes } from '@angular/router';

export const administrationRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./administration-layout/administration-layout.component').then((m) => m.AdministrationLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./administration-home-page/administration-home-page.component').then(
            (m) => m.AdministrationHomePageComponent,
          ),
      },
      {
        path: 'assessments',
        loadComponent: () => import('./assessments-page/assessments-page.component').then((m) => m.AssessmentsPageComponent),
      },
      {
        path: 'assessments/nuevo',
        loadComponent: () =>
          import('./new-assessment-page/new-assessment-page.component').then((m) => m.NewAssessmentPageComponent),
      },
      {
        path: 'assessments/:id',
        loadComponent: () =>
          import('./assessment-detail-page/assessment-detail-page.component').then((m) => m.AssessmentDetailPageComponent),
      },
      {
        path: 'candidatos',
        loadComponent: () => import('./candidatos-page/candidatos-page.component').then((m) => m.CandidatosPageComponent),
      },
      {
        path: 'candidatos/nuevo',
        loadComponent: () =>
          import('./new-candidato-page/new-candidato-page.component').then((m) => m.NewCandidatoPageComponent),
      },
    ],
  },
];
