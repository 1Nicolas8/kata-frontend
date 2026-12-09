import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { PaginaDetalleAssessment } from './pagina-detalle-assessment';

const URL = '/api/administracion/assessments/a1';
const URL_CANDIDATOS = '/api/administracion/candidatos';

const caso = (id: string, esOculto: boolean) => ({ id, orden: 1, entrada: '1 2', salidaEsperada: '3', esOculto });
const pregunta = (id: string, orden: number, casos = [caso(`${id}-v`, false), caso(`${id}-o`, true)]) => ({
  id, orden, titulo: `Pregunta ${orden}`, descripcion: 'd', puntaje: 10, lenguajes: [1], casos,
});
const detalle = (cambios: Record<string, unknown> = {}) => ({
  id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 2, activo: true,
  preguntas: [pregunta('p1', 1)], asignados: ['c2'], faltantes: ['Faltan 1 preguntas por registrar.'], ...cambios,
});
const candidatos = {
  candidatos: [
    { id: 'c1', nombre: 'Ana Gómez', correo: 'ana@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' },
    { id: 'c2', nombre: 'Luis Soto', correo: 'luis@ejemplo.com', activo: true, fechaCreacion: '2026-12-08T10:00:00Z' },
  ],
};

function crear(cuerpo: object = detalle()) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(PaginaDetalleAssessment);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  http.expectOne(URL).flush(cuerpo);
  http.expectOne(URL_CANDIDATOS).flush(candidatos);
  f.detectChanges();
  const escribir = (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  };
  const clic = async (selector: string) => {
    el.querySelector<HTMLElement>(selector)!.click();
    await f.whenStable();
    f.detectChanges();
  };
  return { f, el, http, escribir, clic };
}

function llenarPregunta(c: ReturnType<typeof crear>) {
  c.escribir('titulo', 'Suma');
  c.escribir('descripcion', 'Suma dos números');
  c.escribir('puntaje', '10');
  c.el.querySelector<HTMLInputElement>('#lenguaje-1')!.click();
  c.el.querySelector<HTMLInputElement>('#lenguaje-3')!.click();
}

describe('PaginaDetalleAssessment', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('muestra los datos básicos del assessment y sus preguntas', () => {
    const { el } = crear();
    expect(el.querySelector('h1')!.textContent).toContain('Algoritmos');
    expect(el.textContent).toContain('Lógica básica');
    expect(el.textContent).toContain('60 min');
    expect(el.textContent).toContain('1 de 2');
    expect(el.querySelectorAll('app-lista-preguntas article').length).toBe(1);
    expect(el.querySelector('a.volver')!.getAttribute('href')).toBe('/administracion/assessments');
  });

  it('HU-R1-007 · Assessment incompleto: muestra lo que falta mientras no se pueda asignar', () => {
    const { el } = crear();
    expect(el.querySelector('.incompleto')!.textContent).toContain('Faltan 1 preguntas por registrar.');
  });

  it('un assessment completo no muestra faltantes', () => {
    const { el } = crear(detalle({ faltantes: [] }));
    expect(el.querySelector('.incompleto')).toBeNull();
    expect(el.textContent).toContain('El assessment está completo y puede asignarse.');
  });

  it('un assessment inexistente se informa con un aviso traducido', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(PaginaDetalleAssessment);
    f.detectChanges();
    http.expectOne(URL).flush({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'crudo' }, { status: 404, statusText: 'x' });
    http.expectOne(URL_CANDIDATOS).flush(candidatos);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('app-aviso')!.textContent).toContain('El assessment indicado no existe.');
    expect(el.querySelector('h1')).toBeNull();
  });

  it('HU-R1-005 · Creación de pregunta: envía la pregunta, recarga el detalle y confirma', async () => {
    const c = crear();
    llenarPregunta(c);
    await c.clic('app-formulario-pregunta button[type="submit"]');
    const p = c.http.expectOne(`${URL}/preguntas`);
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ titulo: 'Suma', descripcion: 'Suma dos números', puntaje: 10, lenguajes: [1, 3] });
    p.flush({}, { status: 201, statusText: 'Created' });
    c.http.expectOne(URL).flush(detalle({ preguntas: [pregunta('p1', 1), pregunta('p2', 2)] }));
    c.f.detectChanges();
    expect(c.el.querySelectorAll('app-lista-preguntas article').length).toBe(2);
    expect(c.el.textContent).toContain('Pregunta agregada.');
    expect(c.el.querySelector<HTMLInputElement>('#titulo')!.value).toBe('');
  });

  it('HU-R1-005 · Límite de preguntas: informa que se alcanzó la cantidad definida', async () => {
    const c = crear();
    llenarPregunta(c);
    await c.clic('app-formulario-pregunta button[type="submit"]');
    c.http.expectOne(`${URL}/preguntas`).flush(
      { codigo: 'LIMITE_PREGUNTAS_ALCANZADO', mensaje: 'crudo (2)' },
      { status: 409, statusText: 'x' },
    );
    c.f.detectChanges();
    expect(c.el.querySelector('app-formulario-pregunta app-aviso')!.textContent).toContain(
      'El assessment ya alcanzó la cantidad de preguntas definida.',
    );
    expect(c.el.textContent).not.toContain('crudo');
  });

  it('HU-R1-005 · Campos obligatorios: sin datos no se envía la pregunta', async () => {
    const c = crear();
    await c.clic('app-formulario-pregunta button[type="submit"]');
    c.http.expectNone(`${URL}/preguntas`);
    expect(c.el.querySelector('#lenguajes-error')!.textContent).toContain('Selecciona al menos un lenguaje.');
  });

  it('HU-R1-005 · Puntaje inválido: el error del servidor se muestra junto al campo', async () => {
    const c = crear();
    llenarPregunta(c);
    await c.clic('app-formulario-pregunta button[type="submit"]');
    c.http.expectOne(`${URL}/preguntas`).flush(
      { codigo: 'VALORES_NUMERICOS_INVALIDOS', mensaje: 'crudo', campos: ['puntaje'] },
      { status: 400, statusText: 'x' },
    );
    c.f.detectChanges();
    expect(c.el.querySelector('#puntaje-error')!.textContent).toContain('Ingresa un número entero entre 1 y 32767.');
  });

  it('HU-R1-006 · Registro de caso de prueba: se abre el formulario de la pregunta, se envía y se recarga el detalle', async () => {
    const c = crear();
    expect(c.el.querySelector('app-formulario-caso-prueba')).toBeNull();
    await c.clic('button.agregar-caso');
    expect(c.el.querySelector('app-formulario-caso-prueba h3')!.textContent).toContain('Pregunta 1');
    c.escribir('entrada', '4 5');
    c.escribir('salidaEsperada', '9');
    c.el.querySelector<HTMLInputElement>('#esOculto')!.click();
    await c.clic('app-formulario-caso-prueba button[type="submit"]');
    const p = c.http.expectOne('/api/administracion/preguntas/p1/casos-prueba');
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ entrada: '4 5', salidaEsperada: '9', esOculto: true });
    p.flush({}, { status: 201, statusText: 'Created' });
    c.http.expectOne(URL).flush(detalle());
    c.f.detectChanges();
    expect(c.el.textContent).toContain('Caso de prueba agregado.');
  });

  it('HU-R1-006 · Salida esperada obligatoria: sin salida no se envía el caso', async () => {
    const c = crear();
    await c.clic('button.agregar-caso');
    await c.clic('app-formulario-caso-prueba button[type="submit"]');
    c.http.expectNone('/api/administracion/preguntas/p1/casos-prueba');
    expect(c.el.querySelector('#salidaEsperada-error')!.textContent).toContain('Ingresa la salida esperada.');
  });

  it('un error del servidor al agregar un caso se muestra traducido', async () => {
    const c = crear();
    await c.clic('button.agregar-caso');
    c.escribir('salidaEsperada', '9');
    await c.clic('app-formulario-caso-prueba button[type="submit"]');
    c.http.expectOne('/api/administracion/preguntas/p1/casos-prueba').flush(
      { codigo: 'PREGUNTA_NO_ENCONTRADA', mensaje: 'crudo' },
      { status: 404, statusText: 'x' },
    );
    c.f.detectChanges();
    expect(c.el.querySelector('app-formulario-caso-prueba app-aviso')!.textContent).toContain('La pregunta indicada no existe.');
  });

  it('cancelar cierra el formulario de caso de prueba', async () => {
    const c = crear();
    await c.clic('button.agregar-caso');
    await c.clic('app-formulario-caso-prueba button.cancelar');
    expect(c.el.querySelector('app-formulario-caso-prueba')).toBeNull();
  });

  it('HU-R1-007 · Asignación exitosa: asigna al candidato, recarga el detalle y confirma el estado Pendiente', async () => {
    const c = crear(detalle({ faltantes: [] }));
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-selector-candidatos button[type="submit"]');
    const p = c.http.expectOne(`${URL}/asignaciones`);
    expect(p.request.method).toBe('POST');
    expect(p.request.body).toEqual({ idsCandidatos: ['c1'] });
    p.flush({ asignaciones: [] }, { status: 201, statusText: 'Created' });
    c.http.expectOne(URL).flush(detalle({ faltantes: [], asignados: ['c1', 'c2'] }));
    c.f.detectChanges();
    expect(c.el.textContent).toContain('Assessment asignado. Queda en estado Pendiente para los candidatos seleccionados.');
    expect(c.el.querySelector<HTMLInputElement>('#candidato-c1')!.disabled).toBe(true);
    expect(c.el.querySelector<HTMLInputElement>('#candidato-c1')!.checked).toBe(true);
  });

  it('HU-R1-007 · Asignación duplicada: informa que la asignación ya existe', async () => {
    const c = crear(detalle({ faltantes: [] }));
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-selector-candidatos button[type="submit"]');
    c.http.expectOne(`${URL}/asignaciones`).flush(
      { codigo: 'ASIGNACION_DUPLICADA', mensaje: 'crudo' },
      { status: 409, statusText: 'x' },
    );
    c.f.detectChanges();
    expect(c.el.querySelector('app-selector-candidatos app-aviso')!.textContent).toContain(
      'El assessment ya está asignado a alguno de los candidatos seleccionados.',
    );
  });

  it('HU-R1-007 · Assessment incompleto: informa qué falta e impide la asignación', async () => {
    const c = crear();
    c.el.querySelector<HTMLInputElement>('#candidato-c1')!.click();
    await c.clic('app-selector-candidatos button[type="submit"]');
    c.http.expectOne(`${URL}/asignaciones`).flush(
      { codigo: 'ASSESSMENT_INCOMPLETO', mensaje: 'crudo', faltantes: ['La pregunta 1 no tiene casos de prueba ocultos.'] },
      { status: 409, statusText: 'x' },
    );
    c.f.detectChanges();
    const selector = c.el.querySelector('app-selector-candidatos')!;
    expect(selector.textContent).toContain('El assessment está incompleto y no puede asignarse.');
    expect(selector.querySelector('ul.faltantes li')!.textContent).toContain('La pregunta 1 no tiene casos de prueba ocultos.');
    expect(c.el.textContent).not.toContain('Assessment asignado.');
  });

  it('la lista de candidatos no disponible no impide ver el detalle', () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'a1' }) } } },
      ],
    });
    const http = TestBed.inject(HttpTestingController);
    const f = TestBed.createComponent(PaginaDetalleAssessment);
    f.detectChanges();
    http.expectOne(URL).flush(detalle());
    http.expectOne(URL_CANDIDATOS).flush('<html>traza</html>', { status: 500, statusText: 'x' });
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('h1')!.textContent).toContain('Algoritmos');
    expect(el.textContent).toContain('No fue posible cargar los candidatos.');
    expect(el.textContent).not.toContain('traza');
  });
});
