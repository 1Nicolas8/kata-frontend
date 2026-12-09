import { Routes } from '@angular/router';
import { EditorLoader } from '../../shared/code-editor/editor-loader';
import { MonacoEditorLoader } from '../../shared/code-editor/monaco-editor-loader';

export const presentationRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./presentation-layout/presentation-layout.component').then((m) => m.PresentationLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./asignaciones-page/asignaciones-page.component').then((m) => m.AsignacionesPageComponent),
      },
      {
        path: ':idAsignacion/resultados',
        loadComponent: () =>
          import('./resultados-page/resultados-page.component').then((m) => m.ResultadosPageComponent),
      },
      {
        path: ':idAsignacion',
        // Monaco solo se descarga al abrir la resolución: el cargador real lo importa de forma dinámica.
        providers: [{ provide: EditorLoader, useClass: MonacoEditorLoader }],
        loadComponent: () =>
          import('./resolution-page/resolution-page.component').then((m) => m.ResolutionPageComponent),
      },
    ],
  },
];
