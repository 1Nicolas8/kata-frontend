import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { EditorLoader } from '../../../shared/code-editor/editor-loader';
import { EditorLoaderDouble } from '../../../shared/code-editor/editor-loader.double';
import { DetalleEnvio } from '../models';
import { EnvioDetailPageComponent } from './envio-detail-page.component';

const URL = '/api/administracion/envios/e1';
const envio: DetalleEnvio = {
  id: 'e1',
  idAsignacion: 'as1',
  idPregunta: 'p1',
  codigoFuente: 'a, b = map(int, input().split())\nprint(a + b)',
  lenguaje: { id: 3, nombre: 'Python' },
  fechaEnvio: '2030-01-01T10:10:00.000Z',
  estado: 'Calificado',
  salidaCompilacion: null,
  casosExitosos: 1,
  casosTotales: 2,
  puntajeObtenido: 5,
  casos: [
    { entrada: '1 2', salidaEsperada: '3', salidaObtenida: '3', exitoso: true, error: null, tiempoMs: 12, esOculto: false },
    { entrada: '5 5', salidaEsperada: '10', salidaObtenida: '9', exitoso: false, error: 'Salida distinta', tiempoMs: 10, esOculto: true },
  ],
};

async function abrir(datos: DetalleEnvio | null = envio) {
  const cargador = new EditorLoaderDouble();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: EditorLoader, useValue: cargador },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idEnvio: 'e1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(EnvioDetailPageComponent);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  if (datos) {
    http.expectOne(URL).flush(datos);
    await f.whenStable();
    f.detectChanges();
  }
  return { f, el, http, cargador };
}

const filas = (el: HTMLElement) => [...el.querySelectorAll('tbody tr')];
const celda = (fila: Element, etiqueta: string) => fila.querySelector(`td[data-label="${etiqueta}"]`)!;

describe('EnvioDetailPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra el título enfocable, el estado de carga y la miga hacia resultados', async () => {
    const { f, el, http } = await abrir(null);
    const h1 = el.querySelector('h1')!;
    expect(h1.textContent).toBe('Código del envío');
    expect(h1.getAttribute('tabindex')).toBe('-1');
    expect(el.textContent).toContain('Cargando');
    expect(el.querySelector('nav[aria-label="Migas"] a')!.getAttribute('href')).toBe('/administracion/resultados');
    http.expectOne(URL).flush(envio);
    f.detectChanges();
    expect(el.querySelector('p.tenue[role="status"]')).toBeNull();
  });

  it('HU-R2-007 · Código calificado: muestra el código en el editor de solo lectura con su lenguaje', async () => {
    const { el, cargador } = await abrir();
    expect(el.querySelector('app-code-editor')).not.toBeNull();
    const editor = cargador.instancias[0];
    expect(editor.codigo).toBe(envio.codigoFuente);
    expect(editor.lenguaje).toBe('python');
    expect(editor.soloLectura).toBe(true);
  });

  it('HU-R2-007 · Código calificado: muestra lenguaje, fecha, estado y puntaje del envío', async () => {
    const { el } = await abrir();
    const texto = el.querySelector('.encabezado')!.textContent!.replace(/\s+/g, ' ');
    expect(texto).toContain('Python');
    expect(texto).toMatch(/\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}/);
    expect(texto).toContain('Calificado');
    expect(texto).toContain('1 / 2');
  });

  it('las migas regresan al detalle y al historial de la pregunta', async () => {
    const { el } = await abrir();
    const migas = [...el.querySelectorAll('nav[aria-label="Migas"] a')].map((a) => [a.textContent, a.getAttribute('href')]);
    expect(migas).toEqual([
      ['Resultados', '/administracion/resultados'],
      ['Detalle', '/administracion/resultados/as1'],
      ['Historial', '/administracion/resultados/as1/preguntas/p1/envios'],
    ]);
  });

  it('HU-R2-007 · Código calificado: muestra el resultado por caso de prueba, identificando los ocultos', async () => {
    const { el } = await abrir();
    const [visible, oculto] = filas(el);
    expect(celda(visible, 'Entrada').textContent!.trim()).toBe('1 2');
    expect(celda(visible, 'Salida esperada').textContent).toBe('3');
    expect(celda(visible, 'Salida obtenida').textContent).toBe('3');
    expect(celda(visible, 'Resultado').textContent).toBe('Exitoso');
    expect(celda(visible, 'Error').textContent).toBe('—');
    expect(celda(visible, 'Tiempo').textContent).toBe('12 ms');
    expect(visible.querySelector('.insignia-oculto')).toBeNull();
    expect(celda(oculto, 'Resultado').textContent).toBe('Fallido');
    expect(celda(oculto, 'Error').textContent).toBe('Salida distinta');
    expect(oculto.querySelector('.insignia-oculto')!.textContent).toBe('Oculto');
    expect([...el.querySelectorAll('thead th')].every((th) => th.getAttribute('scope') === 'col')).toBe(true);
  });

  it('un caso sin entrada, salida obtenida o tiempo muestra «—»', async () => {
    const { el } = await abrir({ ...envio, casos: [{ entrada: null, salidaEsperada: '3', salidaObtenida: null, exitoso: false, error: null, tiempoMs: null, esOculto: false }] });
    const fila = filas(el)[0];
    expect(['Entrada', 'Salida obtenida', 'Tiempo'].map((e) => celda(fila, e).textContent!.trim())).toEqual(['—', '—', '—']);
  });

  it('un lenguaje desconocido para el editor se resalta como Python', async () => {
    const { cargador } = await abrir({ ...envio, lenguaje: { id: 99, nombre: 'Otro' } });
    expect(cargador.instancias[0].lenguaje).toBe('python');
  });

  it('muestra la salida de compilación solo si existe', async () => {
    const con = await abrir({ ...envio, estado: 'Error de compilación', salidaCompilacion: 'SyntaxError: línea 1' });
    expect(con.el.querySelector('.compilacion')!.textContent).toContain('SyntaxError: línea 1');
    TestBed.resetTestingModule();
    const sin = await abrir();
    expect(sin.el.querySelector('.compilacion')).toBeNull();
  });

  it('un envío sin casos no muestra la tabla de casos', async () => {
    const { el } = await abrir({ ...envio, casos: [] });
    expect(el.querySelector('table')).toBeNull();
  });

  it('un envío inexistente se muestra como aviso traducido sin editor', async () => {
    const { f, el, http } = await abrir(null);
    http.expectOne(URL).flush({ codigo: 'ENVIO_NO_ENCONTRADO', mensaje: 'x' }, { status: 404, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El envío indicado no existe.');
    expect(el.querySelector('app-code-editor')).toBeNull();
    expect(el.textContent).not.toContain('Cargando');
  });
});
