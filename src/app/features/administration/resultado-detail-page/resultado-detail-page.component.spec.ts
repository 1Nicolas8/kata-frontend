import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { DetalleResultado } from '../models';
import { ResultadoDetailPageComponent } from './resultado-detail-page.component';

const BASE = '/api/administracion/resultados/as1';
const detalle: DetalleResultado = {
  idAsignacion: 'as1',
  candidato: { id: 'c1', nombre: 'Carlos Candidato', correo: 'carlos@ejemplo.com' },
  assessment: { id: 'a1', nombre: 'Evaluación de backend' },
  estado: 'Finalizada',
  puntajeObtenido: 3.33,
  puntajeMaximo: 30,
  tiempoConsumidoSegundos: 1230,
  fechaFin: '2030-01-01T10:20:30.000Z',
  grabacion: { aceptadaEn: '2030-01-01T10:00:00.000Z', url: null },
  preguntas: [
    { id: 'p1', titulo: 'Suma de dos números', orden: 1, puntajeMaximo: 10, lenguaje: { id: 3, nombre: 'Python' }, casosExitosos: 1, casosTotales: 3, puntajeObtenido: 3.33, cantidadEnvios: 2, sinEnvios: false },
    { id: 'p2', titulo: 'Resta de dos números', orden: 2, puntajeMaximo: 20, lenguaje: null, casosExitosos: 0, casosTotales: 2, puntajeObtenido: 0, cantidadEnvios: 0, sinEnvios: true },
  ],
};

function crear() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAsignacion: 'as1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(ResultadoDetailPageComponent);
  f.detectChanges();
  return { f, el: f.nativeElement as HTMLElement, http, navegar };
}

function cargado() {
  const ctx = crear();
  ctx.http.expectOne(BASE).flush(detalle);
  ctx.f.detectChanges();
  return ctx;
}

const filas = (el: HTMLElement) => [...el.querySelectorAll('tbody tr')];
const celda = (fila: Element, etiqueta: string) => fila.querySelector(`td[data-label="${etiqueta}"]`)!;

describe('ResultadoDetailPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el título enfocable, la miga de regreso y el estado de carga', () => {
    const { f, el, http } = crear();
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent).toBe('Detalle del resultado');
    expect(h1.getAttribute('tabindex')).toBe('-1');
    expect(el.querySelector('nav[aria-label="Migas"] a')!.getAttribute('href')).toBe('/administracion/resultados');
    expect(el.textContent).toContain('Cargando');
    http.expectOne(BASE).flush(detalle);
    f.detectChanges();
    expect(el.textContent).not.toContain('Cargando');
  });

  it('el encabezado muestra candidato, assessment, estado, puntaje total y tiempo', () => {
    const { el } = cargado();
    const texto = el.querySelector('.encabezado')!.textContent!.replace(/\s+/g, ' ');
    expect(texto).toContain('Carlos Candidato');
    expect(texto).toContain('carlos@ejemplo.com');
    expect(texto).toContain('Evaluación de backend');
    expect(texto).toContain('Finalizada');
    expect(texto).toContain('3.33 / 30');
    expect(texto).toContain('20 min 30 s');
  });

  it('HU-R2-006 · Detalle por pregunta: muestra lenguaje, casos exitosos sobre el total y puntaje por pregunta', () => {
    const { el } = cargado();
    const [primera] = filas(el);
    expect(celda(primera, 'Pregunta').textContent).toContain('1');
    expect(celda(primera, 'Pregunta').textContent).toContain('Suma de dos números');
    expect(celda(primera, 'Lenguaje').textContent).toBe('Python');
    expect(celda(primera, 'Casos exitosos').textContent).toBe('1 / 3');
    expect(celda(primera, 'Puntaje').textContent).toBe('3.33 / 10');
    expect(celda(primera, 'Envíos').textContent).toBe('2');
    expect([...el.querySelectorAll('thead th')].every((th) => th.getAttribute('scope') === 'col')).toBe(true);
  });

  it('HU-R2-007 · Pregunta sin envíos: indica «Sin envíos» con lenguaje «—» y acciones deshabilitadas', () => {
    const { el } = cargado();
    const sinEnvios = filas(el)[1];
    expect(celda(sinEnvios, 'Lenguaje').textContent).toBe('—');
    expect(celda(sinEnvios, 'Envíos').textContent).toBe('Sin envíos');
    const botones = [...sinEnvios.querySelectorAll('button')];
    expect(botones.map((b) => b.getAttribute('aria-label'))).toEqual([
      'Ver historial de Resta de dos números',
      'Ver código de Resta de dos números',
    ]);
    expect(botones.every((b) => b.disabled)).toBe(true);
  });

  it('«Ver historial» navega al historial de envíos de la pregunta', () => {
    const { el, navegar } = cargado();
    filas(el)[0].querySelector<HTMLButtonElement>('button[aria-label^="Ver historial"]')!.click();
    expect(navegar).toHaveBeenCalledWith(['/administracion/resultados', 'as1', 'preguntas', 'p1', 'envios']);
  });

  it('HU-R2-007 · Código calificado: «Ver código» abre el envío calificado de la pregunta', () => {
    const { el, http, navegar } = cargado();
    filas(el)[0].querySelector<HTMLButtonElement>('button[aria-label^="Ver código"]')!.click();
    http.expectOne(`${BASE}/preguntas/p1/envios`).flush({
      envios: [
        { id: 'e2', fechaEnvio: '2030-01-01T10:10:00.000Z', lenguaje: { id: 3, nombre: 'Python' }, estado: 'Calificado', casosExitosos: 1, casosTotales: 3, puntajeObtenido: 3.33, esCalificado: true },
        { id: 'e1', fechaEnvio: '2030-01-01T10:05:00.000Z', lenguaje: { id: 3, nombre: 'Python' }, estado: 'Calificado', casosExitosos: 0, casosTotales: 3, puntajeObtenido: 0, esCalificado: false },
      ],
    });
    expect(navegar).toHaveBeenCalledWith(['/administracion/envios', 'e2']);
  });

  it('si no se encuentra el envío calificado o falla la consulta, lo informa con un aviso', () => {
    const { f, el, http, navegar } = cargado();
    const verCodigo = () => filas(el)[0].querySelector<HTMLButtonElement>('button[aria-label^="Ver código"]')!.click();
    verCodigo();
    http.expectOne(`${BASE}/preguntas/p1/envios`).flush({ envios: [] });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('No se encontró el envío calificado de la pregunta.');
    verCodigo();
    http.expectOne(`${BASE}/preguntas/p1/envios`).flush('x', { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('un resultado inexistente se muestra como aviso traducido', () => {
    const { f, el, http } = crear();
    http.expectOne(BASE).flush({ codigo: 'ASIGNACION_NO_ENCONTRADA', mensaje: 'x' }, { status: 404, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('La asignación indicada no existe.');
    expect(el.querySelector('table')).toBeNull();
    expect(el.textContent).not.toContain('Cargando');
  });

  describe('grabación de la sesión', () => {
    const bloque = (el: HTMLElement) => el.querySelector('section.grabacion')!;
    const cargarCon = (grabacion: { aceptadaEn: string | null; url: string | null }) => {
      const ctx = crear();
      ctx.http.expectOne(BASE).flush({ ...detalle, grabacion });
      ctx.f.detectChanges();
      return ctx;
    };

    it('muestra el bloque Grabación de la sesión con la fecha y hora de aceptación del aviso', () => {
      const { el } = cargarCon({ aceptadaEn: '2030-01-01T10:00:00.000Z', url: null });
      expect(bloque(el).querySelector('h2')!.textContent).toBe('Grabación de la sesión');
      expect(bloque(el).textContent).toMatch(/Aviso aceptado el \d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}/);
    });

    it('con URL https ofrece el enlace Ver grabación que abre en otra pestaña de forma segura', () => {
      const { el } = cargarCon({ aceptadaEn: '2030-01-01T10:00:00.000Z', url: 'https://ph.ejemplo.com/replay/s1' });
      const enlace = bloque(el).querySelector<HTMLAnchorElement>('a')!;
      expect(enlace.textContent!.trim()).toBe('Ver grabación');
      expect(enlace.getAttribute('href')).toBe('https://ph.ejemplo.com/replay/s1');
      expect(enlace.getAttribute('target')).toBe('_blank');
      expect(enlace.getAttribute('rel')).toBe('noopener noreferrer');
    });

    it.each([['http://ph.ejemplo.com/replay/s1'], ['javascript:alert(1)'], ['no es una url']])(
      'si la URL no es https (%s) no crea el enlace y dice Grabación no disponible',
      (url) => {
        const { el } = cargarCon({ aceptadaEn: '2030-01-01T10:00:00.000Z', url });
        expect(bloque(el).querySelector('a')).toBeNull();
        expect(bloque(el).textContent).toContain('Grabación no disponible');
      },
    );

    it('sin URL guardada dice Grabación no disponible', () => {
      const { el } = cargarCon({ aceptadaEn: '2030-01-01T10:00:00.000Z', url: null });
      expect(bloque(el).querySelector('a')).toBeNull();
      expect(bloque(el).textContent).toContain('Grabación no disponible');
    });

    it('si no hay aceptación registrada lo indica', () => {
      const { el } = cargarCon({ aceptadaEn: null, url: null });
      expect(bloque(el).textContent).toContain('Sin aceptación registrada');
    });
  });
});
