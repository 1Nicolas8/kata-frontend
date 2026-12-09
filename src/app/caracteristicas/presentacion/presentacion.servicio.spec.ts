import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PresentacionServicio } from './presentacion.servicio';

describe('PresentacionServicio', () => {
  let http: HttpTestingController;
  let servicio: PresentacionServicio;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(PresentacionServicio);
  });
  afterEach(() => http.verify());

  it('HU-R1-008 · Listado de assessments asignados consulta las asignaciones del candidato', () => {
    let resultado: unknown;
    servicio.listar().subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/presentacion/asignaciones');
    expect(p.request.method).toBe('GET');
    p.flush({ asignaciones: [], mensaje: 'No tienes evaluaciones asignadas.' });
    expect(resultado).toEqual({ asignaciones: [], mensaje: 'No tienes evaluaciones asignadas.' });
  });

  it('HU-R1-009 · Inicio del assessment llama al endpoint de inicio sin cuerpo', () => {
    servicio.iniciar('as-1').subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/iniciar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toBeNull();
    p.flush({});
  });

  it('HU-R1-009 · Reanudación del assessment consulta el detalle', () => {
    servicio.obtenerDetalle('as-1').subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1');
    expect(p.request.method).toBe('GET');
    p.flush({});
  });

  it('HU-R1-011 · Ejecución envía el lenguaje y el código a la pregunta', () => {
    let resultado: unknown;
    servicio.ejecutar('as-1', 'p-1', { idLenguaje: 3, codigo: 'print(1)' }).subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/preguntas/p-1/ejecutar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idLenguaje: 3, codigo: 'print(1)' });
    p.flush({ compilacionExitosa: true, estado: 'Calificado', casos: [] });
    expect(resultado).toEqual({ compilacionExitosa: true, estado: 'Calificado', casos: [] });
  });

  it('HU-R1-012 · Envío y calificación envía el código al endpoint de envío', () => {
    servicio.enviar('as-1', 'p-1', { idLenguaje: 1, codigo: 'x' }).subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/preguntas/p-1/enviar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idLenguaje: 1, codigo: 'x' });
    p.flush({});
  });

  it('guarda un aviso para el listado y lo entrega una sola vez', () => {
    expect(servicio.tomarAviso()).toBeNull();
    servicio.publicarAviso('El tiempo del assessment terminó.');
    expect(servicio.tomarAviso()).toBe('El tiempo del assessment terminó.');
    expect(servicio.tomarAviso()).toBeNull();
  });
});
