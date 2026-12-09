import { Routes } from '@angular/router';
import { EditorLoader } from '../../shared/code-editor/editor-loader';
import { MonacoEditorLoader } from '../../shared/code-editor/monaco-editor-loader';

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
        path: 'assessments/:idAssessment/editar',
        loadComponent: () =>
          import('./edit-assessment-page/edit-assessment-page.component').then((m) => m.EditAssessmentPageComponent),
      },
      {
        path: 'assessments/:idAssessment/preguntas/nueva',
        loadComponent: () =>
          import('./question-edit-page/question-edit-page.component').then((m) => m.QuestionEditPageComponent),
      },
      {
        path: 'assessments/:idAssessment/preguntas/:idPregunta/editar',
        loadComponent: () =>
          import('./question-edit-page/question-edit-page.component').then((m) => m.QuestionEditPageComponent),
      },
      {
        path: 'assessments/:id',
        loadComponent: () =>
          import('./assessment-detail-page/assessment-detail-page.component').then((m) => m.AssessmentDetailPageComponent),
      },
      {
        path: 'resultados',
        loadComponent: () =>
          import('./resultados-list-page/resultados-list-page.component').then((m) => m.ResultadosListPageComponent),
      },
      {
        path: 'resultados/:idAsignacion',
        loadComponent: () =>
          import('./resultado-detail-page/resultado-detail-page.component').then((m) => m.ResultadoDetailPageComponent),
      },
      {
        path: 'resultados/:idAsignacion/preguntas/:idPregunta/envios',
        loadComponent: () =>
          import('./envios-history-page/envios-history-page.component').then((m) => m.EnviosHistoryPageComponent),
      },
      {
        path: 'envios/:idEnvio',
        // Monaco solo se descarga al abrir el código de un envío: el cargador real lo importa de forma dinámica.
        providers: [{ provide: EditorLoader, useClass: MonacoEditorLoader }],
        loadComponent: () =>
          import('./envio-detail-page/envio-detail-page.component').then((m) => m.EnvioDetailPageComponent),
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
