import { Routes } from '@angular/router';
import { CargadorEditor } from '../../compartido/editor-codigo/cargador-editor';
import { CargadorEditorMonaco } from '../../compartido/editor-codigo/cargador-editor-monaco';

export const rutasPresentacion: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pagina-presentacion/pagina-presentacion').then((m) => m.PaginaPresentacion),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () =>
          import('./pagina-asignaciones/pagina-asignaciones').then((m) => m.PaginaAsignaciones),
      },
      {
        path: ':idAsignacion',
        // Monaco solo se descarga al abrir la resolución: el cargador real lo importa de forma dinámica.
        providers: [{ provide: CargadorEditor, useClass: CargadorEditorMonaco }],
        loadComponent: () =>
          import('./pagina-resolucion/pagina-resolucion').then((m) => m.PaginaResolucion),
      },
    ],
  },
];
