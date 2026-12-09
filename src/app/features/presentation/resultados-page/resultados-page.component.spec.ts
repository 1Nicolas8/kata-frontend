import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ResultadosAssessment } from '../models';
import { ResultadosPageComponent } from './resultados-page.component';

const URL = '/api/presentacion/asignaciones/as-1/resultados';

function resultados(extra: Partial<ResultadosAssessment> = {}): ResultadosAssessment {
  return {
    id: 'as-1', nombre: 'Algoritmos básicos', estado: 'Finalizada', fechaInicio: '2030-01-01T10:00:00.000Z',
    fechaFin: '2030-01-01T10:45:00.000Z', tiempoConsumidoSegundos: 2700, puntajeObtenido: 17, puntajeMaximo: 30,
    preguntasCorrectas: 1, preguntasIncorrectas: 2,
    preguntas: [
      { id: 'p1', orden: 1, titulo: 'Suma de dos números', estado: 'Respondida', correcta: true, casosExitosos: 2, casosTotales: 2, porcentajeCasosExitosos: 100, puntaje: 10, puntajeObtenido: 10 },
      { id: 'p2', orden: 2, titulo: 'Número par', estado: 'Respondida', correcta: false, casosExitosos: 1, casosTotales: 2, porcentajeCasosExitosos: 50, puntaje: 10, puntajeObtenido: 7 },
      { id: 'p3', orden: 3, titulo: 'Factorial', estado: 'Sin responder', correcta: false, casosExitosos: 0, casosTotales: 3, porcentajeCasosExitosos: 0, puntaje: 10, puntajeObtenido: 0 },
    ],
    ...extra,
  };
}

function abrir() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAsignacion: 'as-1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(ResultadosPageComponent);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const texto = () => el.textContent!.replace(/\s+/g, ' ');
  const responder = (cuerpo: unknown, opciones?: { status: number; statusText: string }) => {
    http.expectOne(URL).flush(cuerpo as object, opciones);
    f.detectChanges();
  };
  const resumen = () =>
    Object.fromEntries([...el.querySelectorAll('.resumen dt')].map((dt) => [dt.textContent!.trim(), dt.nextElementSibling!.textContent!.trim()]));
  return { f, el, http, navegar, texto, resumen, responder };
}

describe('ResultadosPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el estado de carga mientras consulta los resultados', () => {
    const { el, responder } = abrir();
    expect(el.querySelector('[role="status"]')!.textContent).toContain('Cargando');
    responder(resultados());
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('HU-R1-015 · Resumen de resultados: muestra el puntaje sobre el máximo, correctas, incorrectas y el tiempo consumido', () => {
    const { el, resumen, responder } = abrir();
    responder(resultados());
    expect(el.querySelector('h1')!.textContent).toContain('Algoritmos básicos');
    expect(resumen()).toEqual({
      'Puntaje obtenido': '17 / 30', 'Preguntas correctas': '1', 'Preguntas incorrectas': '2', 'Tiempo consumido': '45:00',
    });
  });

  it('el tiempo consumido de más de una hora se muestra con horas', () => {
    const { resumen, responder } = abrir();
    responder(resultados({ tiempoConsumidoSegundos: 3725 }));
    expect(resumen()['Tiempo consumido']).toBe('1:02:05');
  });

  it('HU-R1-015 · Criterio de pregunta correcta: indica si cada pregunta es correcta, incluidas las no respondidas como incorrectas', () => {
    const { el, responder } = abrir();
    responder(resultados());
    const filas = [...el.querySelectorAll('tbody tr')];
    const correcta = (i: number) => filas[i].querySelectorAll('td')[1].textContent!.trim();
    expect(correcta(0)).toBe('Sí');
    expect(correcta(1)).toBe('No');
    expect(correcta(2)).toBe('No');
    expect(filas[2].querySelectorAll('td')[0].textContent!.trim()).toBe('Sin responder');
  });

  it('HU-R1-015 · Detalle por pregunta: muestra título, estado, casos exitosos sobre el total, porcentaje y puntaje', () => {
    const { el, responder } = abrir();
    responder(resultados());
    const celdas = (i: number) => [...el.querySelectorAll('tbody tr')[i].querySelectorAll('th, td')].map((c) => c.textContent!.trim());
    expect(celdas(0)).toEqual(['1. Suma de dos números', 'Respondida', 'Sí', '2 / 2', '100 %', '10 / 10']);
    expect(celdas(1)).toEqual(['2. Número par', 'Respondida', 'No', '1 / 2', '50 %', '7 / 10']);
    expect(celdas(2)).toEqual(['3. Factorial', 'Sin responder', 'No', '0 / 3', '0 %', '0 / 10']);
  });

  it('la tabla es accesible: tiene título y encabezados de columna y de fila', () => {
    const { el, responder } = abrir();
    responder(resultados());
    expect(el.querySelector('table caption')!.textContent).toContain('Detalle por pregunta');
    const encabezados = [...el.querySelectorAll('thead th')].map((c) => c.textContent!.trim());
    expect(encabezados).toEqual(['Pregunta', 'Estado', 'Correcta', 'Casos exitosos', 'Porcentaje', 'Puntaje']);
    expect(el.querySelector('tbody th')!.getAttribute('scope')).toBe('row');
  });

  it('el botón Volver a mis evaluaciones lleva al listado', () => {
    const { el, navegar, responder } = abrir();
    responder(resultados());
    const boton = [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Volver a mis evaluaciones')!;
    boton.click();
    expect(navegar).toHaveBeenCalledWith(['/presentacion']);
  });

  it('ASSESSMENT_NO_FINALIZADO muestra el mensaje traducido con un enlace de vuelta a la evaluación', () => {
    const { el, responder } = abrir();
    responder({ codigo: 'ASSESSMENT_NO_FINALIZADO', mensaje: 'texto crudo' }, { status: 409, statusText: 'x' });
    expect(el.querySelector('[aria-live]')!.textContent).toContain('Los resultados solo están disponibles cuando el assessment ha finalizado.');
    expect(el.textContent).not.toContain('texto crudo');
    const enlace = el.querySelector('a')!;
    expect(enlace.textContent!.trim()).toBe('Volver a la evaluación');
    expect(enlace.getAttribute('href')).toBe('/presentacion/as-1');
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it.each([
    ['ASIGNACION_NO_ENCONTRADA', 404, 'La asignación indicada no existe.'],
    ['IDENTIFICADOR_INVALIDO', 400, 'El identificador indicado no es válido.'],
    ['ERROR_INTERNO', 500, 'Ocurrió un error inesperado.'],
  ])('un error %s se muestra traducido, sin texto del servidor ni enlace a la evaluación', (codigo, status, mensaje) => {
    const { el, responder } = abrir();
    responder({ codigo, mensaje: 'texto crudo' }, { status, statusText: 'x' });
    expect(el.querySelector('[aria-live]')!.textContent).toContain(mensaje);
    expect(el.textContent).not.toContain('texto crudo');
    expect(el.querySelector('a')).toBeNull();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('no muestra identificadores internos de la asignación ni de las preguntas', () => {
    const { texto, responder } = abrir();
    responder(resultados());
    expect(texto()).not.toContain('as-1');
    expect(texto()).not.toMatch(/\bp[123]\b/);
  });
});
