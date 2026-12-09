import { rutasPresentacion } from './presentacion.routes';
import { PaginaResultados } from './pagina-resultados/pagina-resultados';

describe('rutasPresentacion', () => {
  it('HU-R1-015 · Resumen de resultados: la ruta :idAsignacion/resultados carga la pantalla de resultados', async () => {
    const hijas = rutasPresentacion[0].children!;
    const ruta = hijas.find((r) => r.path === ':idAsignacion/resultados')!;
    expect(ruta).toBeDefined();
    expect(await (ruta.loadComponent as () => Promise<unknown>)()).toBe(PaginaResultados);
  });

  it('la ruta de resolución sigue disponible en :idAsignacion', () => {
    expect(rutasPresentacion[0].children!.some((r) => r.path === ':idAsignacion')).toBe(true);
  });
});
