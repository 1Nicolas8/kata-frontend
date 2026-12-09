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
});
