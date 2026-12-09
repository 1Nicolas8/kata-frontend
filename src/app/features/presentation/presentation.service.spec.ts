import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { PresentationService } from './presentation.service';

describe('PresentationService', () => {
  let http: HttpTestingController;
  let servicio: PresentationService;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(PresentationService);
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

  it('HU-R1-009 · Inicio del assessment llama al endpoint de inicio con la aceptación de la grabación', () => {
    servicio.iniciar('as-1').subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/iniciar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ aceptaGrabacion: true });
    p.flush({});
  });

  it('Grabación de la sesión: consulta la configuración pública de la grabación', () => {
    let resultado: unknown;
    servicio.obtenerConfiguracionGrabacion().subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/presentacion/configuracion-grabacion');
    expect(p.request.method).toBe('GET');
    p.flush({ habilitada: false });
    expect(resultado).toEqual({ habilitada: false });
  });

  it('Grabación de la sesión: guarda la URL de la grabación con PUT', () => {
    servicio.guardarUrlGrabacion('as-1', 'https://ph.ejemplo.com/replay/x').subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/grabacion');
    expect(p.request.method).toBe('PUT');
    expect(p.request.body).toEqual({ url: 'https://ph.ejemplo.com/replay/x' });
    p.flush(null, { status: 204, statusText: 'No Content' });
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

  it('HU-R1-014 · Finalización manual: llama al endpoint de finalización sin confirmar', () => {
    let resultado: unknown;
    servicio.finalizar('as-1').subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/finalizar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toBeNull();
    p.flush({ estado: 'Finalizada', fechaFin: '2030-01-01T10:45:00.000Z', preguntasSinResponder: 0, puntajeAcumulado: 17 });
    expect(resultado).toEqual({ estado: 'Finalizada', fechaFin: '2030-01-01T10:45:00.000Z', preguntasSinResponder: 0, puntajeAcumulado: 17 });
  });

  it('HU-R1-014 · Preguntas sin responder: al confirmar reenvía la finalización con confirmar verdadero', () => {
    servicio.finalizar('as-1', true).subscribe();
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/finalizar');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ confirmar: true });
    p.flush({});
  });

  it('HU-R1-015 · Resumen de resultados: consulta los resultados de la asignación', () => {
    let resultado: unknown;
    servicio.obtenerResultados('as-1').subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/presentacion/asignaciones/as-1/resultados');
    expect(p.request.method).toBe('GET');
    p.flush({ id: 'as-1' });
    expect(resultado).toEqual({ id: 'as-1' });
  });

  it('guarda un aviso para el listado y lo entrega una sola vez', () => {
    expect(servicio.tomarAviso()).toBeNull();
    servicio.publicarAviso('El tiempo del assessment terminó.');
    expect(servicio.tomarAviso()).toBe('El tiempo del assessment terminó.');
    expect(servicio.tomarAviso()).toBeNull();
  });
});
