import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ResumenEnvio } from '../models';
import { EnviosHistoryPageComponent } from './envios-history-page.component';

const URL = '/api/administracion/resultados/as1/preguntas/p1/envios';
const envios: ResumenEnvio[] = [
  { id: 'e2', fechaEnvio: '2030-01-01T10:10:00.000Z', lenguaje: { id: 3, nombre: 'Python' }, estado: 'Calificado', casosExitosos: 1, casosTotales: 3, puntajeObtenido: 3.33, esCalificado: true },
  { id: 'e1', fechaEnvio: '2030-01-01T10:05:00.000Z', lenguaje: { id: 2, nombre: 'JavaScript' }, estado: 'Error de compilación', casosExitosos: 0, casosTotales: 3, puntajeObtenido: 0, esCalificado: false },
];

function crear() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAsignacion: 'as1', idPregunta: 'p1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(EnviosHistoryPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http, navegar };
}

function cargado(lista: ResumenEnvio[]) {
  const ctx = crear();
  ctx.http.expectOne(URL).flush({ envios: lista });
  ctx.f.detectChanges();
  return ctx;
}

describe('EnviosHistoryPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el título enfocable, las migas de regreso al detalle y el estado de carga', () => {
    const { f, el, http } = crear();
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent).toBe('Historial de envíos');
    expect(h1.getAttribute('tabindex')).toBe('-1');
    const migas = [...el.querySelectorAll('nav[aria-label="Migas"] a')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(migas).toEqual([
      ['Resultados', '/administracion/resultados'],
      ['Detalle', '/administracion/resultados/as1'],
    ]);
    expect(el.textContent).toContain('Cargando');
    http.expectOne(URL).flush({ envios: [] });
    f.detectChanges();
    expect(el.textContent).not.toContain('Cargando');
  });

  it('HU-R2-007 · Historial de envíos: lista todos los envíos con fecha, lenguaje, estado, casos y puntaje', () => {
    const { el } = cargado(envios);
    const filas = [...el.querySelectorAll('tbody tr')];
    expect(filas.length).toBe(2);
    const dato = (fila: Element, etiqueta: string) => fila.querySelector(`td[data-label="${etiqueta}"]`)!.textContent!.trim();
    expect(dato(filas[0], 'Fecha')).toMatch(/^\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}/);
    expect(dato(filas[0], 'Lenguaje')).toBe('Python');
    expect(dato(filas[0], 'Estado')).toBe('Calificado');
    expect(dato(filas[0], 'Casos exitosos')).toBe('1 / 3');
    expect(dato(filas[0], 'Puntaje')).toBe('3.33');
    expect(dato(filas[1], 'Lenguaje')).toBe('JavaScript');
    expect(dato(filas[1], 'Estado')).toBe('Error de compilación');
    expect([...el.querySelectorAll('thead th')].every((th) => th.getAttribute('scope') === 'col')).toBe(true);
  });

  it('HU-R2-007 · Historial de envíos: identifica el envío calificado con una insignia', () => {
    const { el } = cargado(envios);
    const insignias = el.querySelectorAll('.insignia-calificado');
    expect(insignias.length).toBe(1);
    expect(insignias[0].textContent).toBe('Calificado');
    expect(el.querySelectorAll('tbody tr')[0].contains(insignias[0])).toBe(true);
  });

  it('«Ver código» navega al código del envío', () => {
    const { el, navegar } = cargado(envios);
    const botones = el.querySelectorAll<HTMLButtonElement>('tbody button');
    expect(botones[1].getAttribute('aria-label')).toMatch(/^Ver código del envío de \d{2}\/\d{2}\/\d{4}/);
    botones[1].click();
    expect(navegar).toHaveBeenCalledWith(['/administracion/envios', 'e1']);
  });

  it('HU-R2-007 · Pregunta sin envíos: indica que la pregunta no tiene envíos', () => {
    const { el } = cargado([]);
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('.vacio')!.textContent).toContain('Esta pregunta no tiene envíos');
  });

  it('un error se muestra como aviso traducido', () => {
    const { f, el, http } = crear();
    http.expectOne(URL).flush({ codigo: 'PREGUNTA_NO_ENCONTRADA_EN_ASIGNACION', mensaje: 'x' }, { status: 404, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('La pregunta indicada no pertenece al assessment.');
    expect(el.textContent).not.toContain('Cargando');
    expect(el.querySelector('.vacio')).toBeNull();
  });
});
