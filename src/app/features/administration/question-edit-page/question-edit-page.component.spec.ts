import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { PreguntaEditorComponent } from '../assessment-wizard/pregunta-editor/pregunta-editor.component';
import { QuestionEditPageComponent } from './question-edit-page.component';

const URL = '/api/administracion/assessments/a1';
const caso = (id: string, esOculto: boolean, salida = '3') => ({ id, orden: 1, entrada: '1 2', salidaEsperada: salida, esOculto });
const pregunta = (cambios: Record<string, unknown> = {}) => ({
  id: 'p1', orden: 1, titulo: 'Suma', descripcion: 'Suma dos números', puntaje: 10,
  lenguajes: [{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3, plantillaCodigo: null }],
  casos: [caso('k1', false), caso('k2', true)], ...cambios,
});
const detalle = (cambios: Record<string, unknown> = {}) => ({
  id: 'a1', nombre: 'Algoritmos', descripcion: 'd', tiempoLimiteMin: 60, cantidadPreguntas: 3, activo: true, tieneEnvios: false,
  preguntas: [pregunta()], asignados: [], faltantes: [], ...cambios,
});

function crear(cuerpo: object | null = detalle(), idPregunta: string | null = 'p1', estado = 200) {
  const params: Record<string, string> = { idAssessment: 'a1' };
  if (idPregunta !== null) params['idPregunta'] = idPregunta;
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(params) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(QuestionEditPageComponent);
  const el = f.nativeElement as HTMLElement;
  f.detectChanges();
  if (cuerpo !== null) http.expectOne(URL).flush(cuerpo, estado === 200 ? {} : { status: estado, statusText: 'x' });
  f.detectChanges();
  const editor = () => f.debugElement.query(By.directive(PreguntaEditorComponent))?.componentInstance as PreguntaEditorComponent;
  const cambiar = (cambios: Record<string, unknown>) => {
    editor().cambio.emit({ ...editor().pregunta(), ...cambios } as never);
    f.detectChanges();
  };
  const guardar = () => {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    f.detectChanges();
  };
  return { f, el, http, navegar, editor, cambiar, guardar };
}

const peticion = (http: HttpTestingController, metodo: string, url: string): TestRequest =>
  http.expectOne((r) => r.method === metodo && r.url === url);

describe('QuestionEditPageComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('HU-R2-003 · carga la pregunta en el editor del asistente con sus datos, lenguajes, plantillas y casos', () => {
    const { el, editor } = crear();
    expect(el.querySelector('h1')!.textContent).toContain('Editar pregunta 1');
    expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.value).toBe('Suma');
    expect(el.querySelector<HTMLInputElement>('#pregunta-puntaje')!.value).toBe('10');
    expect(editor().pregunta().lenguajes).toEqual([1, 3]);
    expect(editor().pregunta().plantillas).toEqual({ 1: 'class Main {}', 3: '' });
    expect(editor().pregunta().casos.map((c) => c.clave)).toEqual(['k1', 'k2']);
    expect(el.querySelector('a.cancelar')!.getAttribute('href')).toBe('/administracion/assessments/a1');
  });

  it('HU-R2-003 · Edición de pregunta: guarda título, enunciado, puntaje y lenguajes con PUT y vuelve al detalle', () => {
    const { http, navegar, cambiar, guardar } = crear();
    cambiar({ titulo: ' Suma de dos ', puntaje: '15' });
    guardar();
    const p = peticion(http, 'PUT', '/api/administracion/preguntas/p1');
    expect(p.request.body).toEqual({
      titulo: 'Suma de dos', descripcion: 'Suma dos números', puntaje: 15,
      lenguajes: [{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3 }],
    });
    p.flush({});
    expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1'], { state: { exito: 'Pregunta actualizada.' } });
  });

  it('HU-R2-003 · Edición de casos de prueba: elimina los quitados, modifica los cambiados y crea los nuevos', () => {
    const { http, navegar, editor, cambiar, guardar } = crear(
      detalle({ preguntas: [pregunta({ casos: [caso('k1', false), caso('k2', true), caso('k3', true)] })] }),
    );
    const [k1, , k3] = editor().pregunta().casos;
    cambiar({
      casos: [
        { ...k1, salidaEsperada: '99' },
        k3,
        { clave: 'nuevo-1', entrada: '', salidaEsperada: '7', esOculto: false },
      ],
    });
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p1').flush({});
    peticion(http, 'DELETE', '/api/administracion/casos-prueba/k2').flush(null, { status: 204, statusText: 'No Content' });
    const editado = peticion(http, 'PUT', '/api/administracion/casos-prueba/k1');
    expect(editado.request.body).toEqual({ entrada: '1 2', salidaEsperada: '99', esOculto: false });
    editado.flush({});
    const creado = peticion(http, 'POST', '/api/administracion/preguntas/p1/casos-prueba');
    expect(creado.request.body).toEqual({ salidaEsperada: '7', esOculto: false });
    creado.flush({});
    expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1'], { state: { exito: 'Pregunta actualizada.' } });
  });

  it('un caso sin cambios no genera ninguna petición', () => {
    const { http, guardar } = crear();
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p1').flush({});
    http.expectNone((r) => r.url.includes('casos-prueba'));
  });

  it('una pregunta incompleta impide guardar y lista lo que falta', () => {
    const { f, el, http, cambiar, guardar } = crear();
    cambiar({ titulo: '', casos: [] });
    guardar();
    http.expectNone((r) => r.method !== 'GET');
    f.detectChanges();
    expect(el.querySelector('.problemas')!.textContent).toContain('Falta el título.');
    expect(el.querySelector('.problemas')!.textContent).toContain('Falta al menos un caso visible.');
  });

  it('si algo falla muestra el error y recarga el estado real de la pregunta', () => {
    const { f, el, http, editor, cambiar, guardar } = crear(
      detalle({ preguntas: [pregunta({ casos: [caso('k1', false), caso('k2', true), caso('k3', true)] })] }),
    );
    cambiar({ casos: editor().pregunta().casos.slice(0, 2) });
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p1').flush({});
    peticion(http, 'DELETE', '/api/administracion/casos-prueba/k3').flush(
      { codigo: 'CASO_PRUEBA_NO_ENCONTRADO', mensaje: 'x' },
      { status: 404, statusText: 'x' },
    );
    http.expectOne(URL).flush(detalle({ preguntas: [pregunta({ casos: [caso('k1', false), caso('k2', true)] })] }));
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El caso de prueba indicado no existe.');
    expect(editor().pregunta().casos.map((c) => c.clave)).toEqual(['k1', 'k2']);
    expect(el.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });

  it('un error en la pregunta (PUT) se muestra y no toca los casos', () => {
    const { f, el, http, guardar } = crear();
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p1').flush(
      { codigo: 'TITULO_INVALIDO', mensaje: 'x' },
      { status: 400, statusText: 'x' },
    );
    http.expectOne(URL).flush(detalle());
    f.detectChanges();
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El título no puede superar los 150 caracteres.');
  });

  it('HU-R2-003 · Pregunta en assessment con envíos: pantalla de solo lectura con el aviso y sin guardar', () => {
    const { el } = crear(detalle({ tieneEnvios: true }));
    expect(el.querySelector('.solo-lectura')!.textContent).toContain('envíos registrados');
    expect(el.querySelector('fieldset')!.disabled).toBe(true);
    expect(el.querySelector('button[type="submit"]')).toBeNull();
    expect(el.querySelector('#pregunta-titulo')).not.toBeNull();
  });

  it('HU-R2-003 · Nueva pregunta en un assessment existente: crea la pregunta y luego sus casos en orden', () => {
    const { el, http, navegar, cambiar, guardar } = crear(detalle(), null);
    expect(el.querySelector('h1')!.textContent).toContain('Nueva pregunta');
    cambiar({
      titulo: 'Resta', descripcion: 'Resta dos números', puntaje: '5', lenguajes: [2], plantillas: {},
      casos: [
        { clave: 'a', entrada: '4 1', salidaEsperada: '3', esOculto: false },
        { clave: 'b', entrada: '', salidaEsperada: '0', esOculto: true },
      ],
    });
    guardar();
    const p = peticion(http, 'POST', `${URL}/preguntas`);
    expect(p.request.body).toEqual({ titulo: 'Resta', descripcion: 'Resta dos números', puntaje: 5, lenguajes: [{ id: 2 }] });
    p.flush({ id: 'p9' }, { status: 201, statusText: 'Created' });
    const c1 = peticion(http, 'POST', '/api/administracion/preguntas/p9/casos-prueba');
    expect(c1.request.body).toEqual({ entrada: '4 1', salidaEsperada: '3', esOculto: false });
    c1.flush({}, { status: 201, statusText: 'Created' });
    const c2 = peticion(http, 'POST', '/api/administracion/preguntas/p9/casos-prueba');
    expect(c2.request.body).toEqual({ salidaEsperada: '0', esOculto: true });
    c2.flush({}, { status: 201, statusText: 'Created' });
    expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1'], { state: { exito: 'Pregunta agregada.' } });
  });

  it('si falla un caso de la pregunta nueva, la pregunta ya creada pasa a edición con el estado real', () => {
    const { f, el, http, editor, cambiar, guardar } = crear(detalle(), null);
    cambiar({
      titulo: 'Resta', descripcion: 'd', puntaje: '5', lenguajes: [2], plantillas: {},
      casos: [
        { clave: 'a', entrada: '', salidaEsperada: '3', esOculto: false },
        { clave: 'b', entrada: '', salidaEsperada: '0', esOculto: true },
      ],
    });
    guardar();
    peticion(http, 'POST', `${URL}/preguntas`).flush({ id: 'p9' }, { status: 201, statusText: 'Created' });
    peticion(http, 'POST', '/api/administracion/preguntas/p9/casos-prueba').flush({}, { status: 201, statusText: 'Created' });
    peticion(http, 'POST', '/api/administracion/preguntas/p9/casos-prueba').flush('x', { status: 500, statusText: 'x' });
    http.expectOne(URL).flush(
      detalle({ preguntas: [pregunta(), pregunta({ id: 'p9', orden: 2, titulo: 'Resta', casos: [caso('n1', false), caso('n2', true)] })] }),
    );
    f.detectChanges();
    expect(el.querySelector('h1')!.textContent).toContain('Editar pregunta 2');
    expect(el.querySelector('app-alert-message')!.textContent).toContain('Ocurrió un error inesperado.');
    expect(editor().pregunta().casos.map((c) => c.clave)).toEqual(['n1', 'n2']);
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p9').flush({});
  });

  it('una pregunta que no existe en el assessment se informa con un aviso', () => {
    const { el } = crear(detalle(), 'zzz');
    expect(el.querySelector('app-alert-message')!.textContent).toContain('La pregunta indicada no existe.');
    expect(el.querySelector('app-pregunta-editor')).toBeNull();
  });

  it('un error al cargar el assessment se muestra traducido', () => {
    const { el } = crear({ codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'x' }, 'p1', 404);
    expect(el.querySelector('app-alert-message')!.textContent).toContain('El assessment indicado no existe.');
    expect(el.querySelector('form')).toBeNull();
  });

  it('impide el doble envío mientras guarda', () => {
    const { http, guardar } = crear();
    guardar();
    guardar();
    peticion(http, 'PUT', '/api/administracion/preguntas/p1').flush({});
  });
});
