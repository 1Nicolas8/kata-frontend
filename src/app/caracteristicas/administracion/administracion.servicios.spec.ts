import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AssessmentsServicio } from './assessments.servicio';
import { CandidatosServicio } from './candidatos.servicio';

describe('servicios de administración', () => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('CandidatosServicio.listar devuelve la lista de candidatos', () => {
    const candidato = { id: '1', nombre: 'Ana', correo: 'a@b.co', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' };
    let resultado: unknown;
    TestBed.inject(CandidatosServicio).listar().subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/administracion/candidatos');
    expect(p.request.method).toBe('GET');
    p.flush({ candidatos: [candidato] });
    expect(resultado).toEqual([candidato]);
  });

  it('CandidatosServicio.crear envía nombre, correo y clave', () => {
    let creado: unknown;
    TestBed.inject(CandidatosServicio)
      .crear({ nombre: 'Ana', correo: 'a@b.co', clave: 'clave1234' })
      .subscribe((r) => (creado = r));
    const p = http.expectOne('/api/administracion/candidatos');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ nombre: 'Ana', correo: 'a@b.co', clave: 'clave1234' });
    p.flush({ id: '9', nombre: 'Ana', correo: 'a@b.co', rol: 2 });
    expect(creado).toEqual({ id: '9', nombre: 'Ana', correo: 'a@b.co', rol: 2 });
  });

  it('AssessmentsServicio.listar devuelve la lista de assessments', () => {
    const assessment = {
      id: '1', nombre: 'Full Stack', descripcion: 'd', tiempoLimiteMin: 60,
      cantidadPreguntas: 3, preguntasRegistradas: 1, activo: true,
    };
    let resultado: unknown;
    TestBed.inject(AssessmentsServicio).listar().subscribe((r) => (resultado = r));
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
    TestBed.inject(AssessmentsServicio).crear(solicitud).subscribe((r) => (creado = r));
    const p = http.expectOne('/api/administracion/assessments');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual(solicitud);
    p.flush(respuesta, { status: 201, statusText: 'Created' });
    expect(creado).toEqual(respuesta);
  });

  it('AssessmentsServicio.obtener devuelve el detalle', () => {
    const detalle = {
      id: 'a1', nombre: 'n', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 1, activo: true,
      preguntas: [], asignados: [], faltantes: ['Faltan preguntas'],
    };
    let resultado: unknown;
    TestBed.inject(AssessmentsServicio).obtener('a1').subscribe((r) => (resultado = r));
    const p = http.expectOne('/api/administracion/assessments/a1');
    expect(p.request.method).toBe('GET');
    p.flush(detalle);
    expect(resultado).toEqual(detalle);
  });

  it('AssessmentsServicio.asignar envía los ids de candidatos', () => {
    TestBed.inject(AssessmentsServicio).asignar('a1', ['c1', 'c2']).subscribe();
    const p = http.expectOne('/api/administracion/assessments/a1/asignaciones');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idsCandidatos: ['c1', 'c2'] });
    p.flush({ asignaciones: [] });
  });
});
