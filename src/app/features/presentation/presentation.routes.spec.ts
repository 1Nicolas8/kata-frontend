import { presentationRoutes } from './presentation.routes';
import { ResultadosPageComponent } from './resultados-page/resultados-page.component';

describe('presentationRoutes', () => {
  it('HU-R1-015 · Resumen de resultados: la ruta :idAsignacion/resultados carga la pantalla de resultados', async () => {
    const hijas = presentationRoutes[0].children!;
    const ruta = hijas.find((r) => r.path === ':idAsignacion/resultados')!;
    expect(ruta).toBeDefined();
    expect(await (ruta.loadComponent as () => Promise<unknown>)()).toBe(ResultadosPageComponent);
  });

  it('la ruta de resolución sigue disponible en :idAsignacion', () => {
    expect(presentationRoutes[0].children!.some((r) => r.path === ':idAsignacion')).toBe(true);
  });
});
