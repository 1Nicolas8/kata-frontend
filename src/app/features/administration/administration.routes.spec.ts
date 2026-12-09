import { EditorLoader } from '../../shared/code-editor/editor-loader';
import { MonacoEditorLoader } from '../../shared/code-editor/monaco-editor-loader';
import { administrationRoutes } from './administration.routes';
import { EditAssessmentPageComponent } from './edit-assessment-page/edit-assessment-page.component';
import { EnvioDetailPageComponent } from './envio-detail-page/envio-detail-page.component';
import { EnviosHistoryPageComponent } from './envios-history-page/envios-history-page.component';
import { NewAssessmentPageComponent } from './new-assessment-page/new-assessment-page.component';
import { ResultadoDetailPageComponent } from './resultado-detail-page/resultado-detail-page.component';
import { ResultadosListPageComponent } from './resultados-list-page/resultados-list-page.component';

const hijas = administrationRoutes[0].children!;
const ruta = (path: string) => hijas.find((r) => r.path === path)!;

describe('administrationRoutes: trazabilidad de resultados', () => {
  it.each([
    ['resultados', ResultadosListPageComponent],
    ['resultados/:idAsignacion', ResultadoDetailPageComponent],
    ['resultados/:idAsignacion/preguntas/:idPregunta/envios', EnviosHistoryPageComponent],
    ['envios/:idEnvio', EnvioDetailPageComponent],
  ])('la ruta %s se carga de forma diferida', async (path, componente) => {
    const definicion = ruta(path);
    expect(definicion).toBeDefined();
    expect(await (definicion.loadComponent as () => Promise<unknown>)()).toBe(componente);
  });

  it('solo la pantalla del código del envío provee el cargador real de Monaco', () => {
    const conCargador = hijas.filter((r) => r.providers?.some((p) => (p as { provide?: unknown }).provide === EditorLoader));
    expect(conCargador.map((r) => r.path)).toEqual(['envios/:idEnvio']);
    expect(ruta('envios/:idEnvio').providers).toEqual([{ provide: EditorLoader, useClass: MonacoEditorLoader }]);
  });
});

describe('administrationRoutes: edición de assessments con el mismo asistente', () => {
  it.each([
    ['assessments/nuevo', NewAssessmentPageComponent],
    ['assessments/:idAssessment/editar', EditAssessmentPageComponent],
  ])('HU-R2-001 · la ruta %s carga el asistente de forma diferida', async (path, componente) => {
    expect(await (ruta(path).loadComponent as () => Promise<unknown>)()).toBe(componente);
  });

  it('HU-R2-003 · las pantallas individuales de pregunta ya no existen: se edita dentro del asistente', () => {
    expect(hijas.map((r) => r.path).filter((p) => p?.startsWith('assessments') && p.includes('preguntas'))).toEqual([]);
  });
});
