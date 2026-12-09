import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ResultadosService } from './resultados.service';

const BASE = '/api/administracion';

function crear() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { servicio: TestBed.inject(ResultadosService), http: TestBed.inject(HttpTestingController) };
}

describe('ResultadosService', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('listar sin filtros consulta sin parámetros y devuelve la lista', () => {
    const { servicio, http } = crear();
    let resultado: unknown;
    servicio.listar({}).subscribe((r) => (resultado = r));
    const peticion = http.expectOne(`${BASE}/resultados`);
    expect(peticion.request.params.keys()).toEqual([]);
    peticion.flush({ resultados: [{ idAsignacion: 'x' }] });
    expect(resultado).toEqual([{ idAsignacion: 'x' }]);
  });

  it('listar envía idAssessment e idCandidato cuando se filtra', () => {
    const { servicio, http } = crear();
    servicio.listar({ idAssessment: 'a1', idCandidato: 'c1' }).subscribe();
    const peticion = http.expectOne((p) => p.url === `${BASE}/resultados`);
    expect(peticion.request.params.get('idAssessment')).toBe('a1');
    expect(peticion.request.params.get('idCandidato')).toBe('c1');
    peticion.flush({ resultados: [] });
  });

  it('obtener consulta el detalle de la asignación', () => {
    const { servicio, http } = crear();
    let detalle: unknown;
    servicio.obtener('as1').subscribe((d) => (detalle = d));
    http.expectOne(`${BASE}/resultados/as1`).flush({ idAsignacion: 'as1' });
    expect(detalle).toEqual({ idAsignacion: 'as1' });
  });

  it('listarEnvios devuelve los envíos de la pregunta', () => {
    const { servicio, http } = crear();
    let resultado: unknown;
    servicio.listarEnvios('as1', 'p1').subscribe((r) => (resultado = r));
    http.expectOne(`${BASE}/resultados/as1/preguntas/p1/envios`).flush({ envios: [{ id: 'e1' }] });
    expect(resultado).toEqual([{ id: 'e1' }]);
  });

  it('obtenerEnvio consulta el envío por su identificador', () => {
    const { servicio, http } = crear();
    let envio: unknown;
    servicio.obtenerEnvio('e1').subscribe((e) => (envio = e));
    http.expectOne(`${BASE}/envios/e1`).flush({ id: 'e1' });
    expect(envio).toEqual({ id: 'e1' });
  });
});
