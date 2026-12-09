import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AssessmentsService } from './assessments.service';
import { CandidatosService } from './candidatos.service';
import { PreguntasService } from './preguntas.service';

describe('servicios de administración', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('CandidatosService.listar devuelve la lista de candidatos', () => {
    const candidato = { id: '1', nombre: 'Ana', correo: 'a@b.co', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' };
    let resultado: unknown;
    TestBed.inject(CandidatosService).listar().subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/administracion/candidatos');
    expect(p.request.method).toBe('GET');
    p.flush({ candidatos: [candidato] });
    expect(resultado).toEqual([candidato]);
  });

  it('CandidatosService.crear envía nombre, correo y clave', () => {
    let creado: unknown;
    TestBed.inject(CandidatosService)
      .crear({ nombre: 'Ana', correo: 'a@b.co', clave: 'clave1234' })
      .subscribe((r) => (creado = r));
    const p = http.expectOne('/api/administracion/candidatos');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ nombre: 'Ana', correo: 'a@b.co', clave: 'clave1234' });
    p.flush({ id: '9', nombre: 'Ana', correo: 'a@b.co', rol: 2 });
    expect(creado).toEqual({ id: '9', nombre: 'Ana', correo: 'a@b.co', rol: 2 });
  });

  it('AssessmentsService.listar devuelve la lista de assessments', () => {
    const assessment = {
      id: '1', nombre: 'Full Stack', descripcion: 'd', tiempoLimiteMin: 60,
      cantidadPreguntas: 3, preguntasRegistradas: 1, activo: true,
    };
    let resultado: unknown;
    TestBed.inject(AssessmentsService).listar().subscribe((r) => (resultado = r));
    http.expectOne('/api/administracion/assessments').flush({ assessments: [assessment] });
    expect(resultado).toEqual([assessment]);
  });

  it('HU-R1-004 · Creación completa del assessment: envía datos básicos, preguntas, plantillas y casos en una sola petición', () => {
    const solicitud = {
      nombre: 'Algoritmos',
      descripcion: 'd',
      tiempoLimiteMin: 60,
      preguntas: [
        {
          titulo: 't', descripcion: 'e', puntaje: 10,
          lenguajes: [{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3 }],
          casos: [{ entrada: '1', salidaEsperada: '2', esOculto: false }, { salidaEsperada: '3', esOculto: true }],
        },
      ],
    };
    const respuesta = { id: 'a1', nombre: 'Algoritmos', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 1, activo: true, preguntas: [{ id: 'p1', orden: 1 }] };
    let creado: unknown;
    TestBed.inject(AssessmentsService).crear(solicitud).subscribe((r) => (creado = r));
    const p = http.expectOne('/api/administracion/assessments');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual(solicitud);
    p.flush(respuesta, { status: 201, statusText: 'Created' });
    expect(creado).toEqual(respuesta);
  });

  it('AssessmentsService.obtener devuelve el detalle', () => {
    const detalle = {
      id: 'a1', nombre: 'n', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 1, activo: true,
      preguntas: [], asignados: [], faltantes: ['Faltan preguntas'],
    };
    let resultado: unknown;
    TestBed.inject(AssessmentsService).obtener('a1').subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/administracion/assessments/a1');
    expect(p.request.method).toBe('GET');
    p.flush(detalle);
    expect(resultado).toEqual(detalle);
  });

  it('AssessmentsService.asignar envía los ids de candidatos', () => {
    TestBed.inject(AssessmentsService).asignar('a1', ['c1', 'c2']).subscribe();
    const p = http.expectOne('/api/administracion/assessments/a1/asignaciones');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idsCandidatos: ['c1', 'c2'] });
    p.flush({ asignaciones: [] });
  });
});

describe('servicios de administración · gestión (Release 2)', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('HU-R2-004 · CandidatosService.listar envía la búsqueda y omite el parámetro si está vacía', () => {
    const servicio = TestBed.inject(CandidatosService);
    servicio.listar('ana').subscribe();
    const con = http.expectOne((r) => r.url === '/api/administracion/candidatos');
    expect(con.request.params.get('busqueda')).toBe('ana');
    con.flush({ candidatos: [] });
    servicio.listar('  ').subscribe();
    const sin = http.expectOne((r) => r.url === '/api/administracion/candidatos');
    expect(sin.request.params.has('busqueda')).toBe(false);
    sin.flush({ candidatos: [] });
  });

  it('HU-R2-005 · CandidatosService.cambiarEstado hace PATCH del estado', () => {
    let resultado: unknown;
    TestBed.inject(CandidatosService).cambiarEstado('c1', false).subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/administracion/candidatos/c1/estado');
    expect(p.request.method).toBe('PATCH');
    expect(p.request.body).toEqual({ activo: false });
    p.flush({ id: 'c1', nombre: 'Ana', correo: 'a@b.co', activo: false });
    expect(resultado).toEqual({ id: 'c1', nombre: 'Ana', correo: 'a@b.co', activo: false });
  });

  it('HU-R2-001 · AssessmentsService.editar hace PUT con los cuatro datos', () => {
    const solicitud = { nombre: 'n', descripcion: 'd', tiempoLimiteMin: 90, cantidadPreguntas: 3 };
    TestBed.inject(AssessmentsService).editar('a1', solicitud).subscribe();
    const p = http.expectOne('/api/administracion/assessments/a1');
    expect(p.request.method).toBe('PUT');
    expect(p.request.body).toEqual(solicitud);
    p.flush({});
  });

  it('HU-R2-002 · AssessmentsService.eliminar hace DELETE y cambiarEstado hace PATCH', () => {
    const servicio = TestBed.inject(AssessmentsService);
    servicio.eliminar('a1').subscribe();
    const d = http.expectOne('/api/administracion/assessments/a1');
    expect(d.request.method).toBe('DELETE');
    d.flush(null, { status: 204, statusText: 'No Content' });
    servicio.cambiarEstado('a1', false).subscribe();
    const p = http.expectOne('/api/administracion/assessments/a1/estado');
    expect(p.request.method).toBe('PATCH');
    expect(p.request.body).toEqual({ activo: false });
    p.flush({});
  });

  it('HU-R2-003 · AssessmentsService.crearPregunta hace POST de los datos de la pregunta', () => {
    const datos = { titulo: 't', descripcion: 'd', puntaje: 10, lenguajes: [{ id: 1 }] };
    TestBed.inject(AssessmentsService).crearPregunta('a1', datos).subscribe();
    const p = http.expectOne('/api/administracion/assessments/a1/preguntas');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual(datos);
    p.flush({});
  });

  it('HU-R2-003 · PreguntasService edita y elimina preguntas y casos de prueba', () => {
    const servicio = TestBed.inject(PreguntasService);
    const datos = { titulo: 't', descripcion: 'd', puntaje: 10, lenguajes: [{ id: 1 }] };
    const caso = { entrada: '1', salidaEsperada: '2', esOculto: true };
    const casos: [string, string, string, unknown?][] = [
      ['PUT', '/api/administracion/preguntas/p1', 'editar', datos],
      ['DELETE', '/api/administracion/preguntas/p1', 'eliminar'],
      ['POST', '/api/administracion/preguntas/p1/casos-prueba', 'crearCaso', caso],
      ['PUT', '/api/administracion/casos-prueba/k1', 'editarCaso', caso],
      ['DELETE', '/api/administracion/casos-prueba/k1', 'eliminarCaso'],
    ];
    servicio.editar('p1', datos).subscribe();
    servicio.eliminar('p1').subscribe();
    servicio.crearCaso('p1', caso).subscribe();
    servicio.editarCaso('k1', caso).subscribe();
    servicio.eliminarCaso('k1').subscribe();
    for (const [metodo, url, , cuerpo] of casos) {
      const p = http.expectOne((r) => r.method === metodo && r.url === url);
      if (cuerpo !== undefined) expect(p.request.body).toEqual(cuerpo);
      p.flush({});
    }
  });
});
