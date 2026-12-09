import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { DetalleAssessment, Pregunta } from '../models';
import { AssessmentWizardPageComponent } from './assessment-wizard-page.component';

const URL = '/api/administracion/assessments/a1';
const CLAVE_EDICION = 'kata.borrador-assessment.a1';
const CLAVE_CREACION = 'kata.borrador-assessment';

const pregunta = (id: string, titulo: string, orden: number): Pregunta => ({
  id,
  orden,
  titulo,
  descripcion: `Enunciado de ${titulo}`,
  puntaje: 10,
  lenguajes: [{ id: 1, nombre: 'Java', plantillaCodigo: 'class Main {}' }],
  casos: [
    { id: `${id}-k1`, orden: 1, entrada: '2 3', salidaEsperada: '5', esOculto: false },
    { id: `${id}-k2`, orden: 2, entrada: '', salidaEsperada: '0', esOculto: true },
  ],
});
const detalle = (extra: Partial<DetalleAssessment> = {}): DetalleAssessment => ({
  id: 'a1',
  nombre: 'Algoritmos',
  descripcion: 'Lógica básica',
  tiempoLimiteMin: 60,
  cantidadPreguntas: 2,
  activo: true,
  tieneEnvios: false,
  asignados: [],
  faltantes: [],
  preguntas: [pregunta('p1', 'Suma', 1), pregunta('p2', 'Resta', 2)],
  ...extra,
});

interface Opciones {
  query?: Record<string, string>;
  respuesta?: DetalleAssessment | { status: number; cuerpo: unknown };
}

function crear({ query = {}, respuesta = detalle() }: Opciones = {}) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(AssessmentWizardPageComponent);
  f.componentRef.setInput('modo', 'editar');
  f.componentRef.setInput('idAssessment', 'a1');
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const asentar = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };
  const cargar = async () => {
    const peticion = http.expectOne(URL);
    expect(peticion.request.method).toBe('GET');
    if ('cuerpo' in respuesta) peticion.flush(respuesta.cuerpo as never, { status: respuesta.status, statusText: 'x' });
    else peticion.flush(respuesta);
    await asentar();
  };
  const boton = (texto: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.trim() === texto)!;
  const clic = async (texto: string) => {
    boton(texto).click();
    await asentar();
  };
  const escribir = async (id: string, valor: string) => {
    const campo = el.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    await asentar();
  };
  const pasoActual = () => el.querySelector('[aria-current="step"] .numero')?.textContent;
  const texto = () => el.textContent!.replace(/\s+/g, ' ');
  const aPaso3 = async () => {
    await clic('Siguiente');
    await clic('Siguiente');
  };
  return { f, el, http, navegar, asentar, cargar, boton, clic, escribir, pasoActual, texto, aPaso3 };
}

describe('AssessmentWizardPageComponent · modo edición', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  describe('carga del assessment', () => {
    it('mientras llega el detalle muestra «Cargando…» y todavía no muestra el asistente', async () => {
      const { el, cargar, texto } = crear();
      expect(texto()).toContain('Cargando…');
      expect(el.querySelector('app-step-indicator')).toBeNull();
      await cargar();
    });

    it('HU-R2-001 · Mismo asistente: tras cargar muestra el paso 1 con título de edición, indicador de tres pasos y los datos', async () => {
      const { el, cargar, pasoActual, texto } = crear();
      await cargar();
      expect(el.querySelector('h1')!.textContent).toContain('Editar assessment');
      expect(el.querySelectorAll('app-step-indicator li')).toHaveLength(3);
      expect(el.querySelector('nav')!.getAttribute('aria-label')).toBe('Progreso de la edición');
      expect(pasoActual()).toBe('1');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Algoritmos');
      expect(el.querySelector<HTMLTextAreaElement>('#descripcion')!.value).toBe('Lógica básica');
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.value).toBe('60');
      expect(texto()).not.toContain('Cargando…');
      expect(document.activeElement).toBe(el.querySelector('h2'));
    });

    it('la cantidad de preguntas no se edita: no existe el campo en ningún paso, se deriva de las preguntas', async () => {
      const { el, cargar, clic, texto } = crear();
      await cargar();
      expect(texto()).not.toContain('Cantidad de preguntas');
      await clic('Siguiente');
      expect(texto()).not.toContain('Cantidad de preguntas');
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(2);
    });

    it('HU-R2-001 · Un assessment inexistente muestra el aviso traducido y no muestra el formulario', async () => {
      const { el, cargar, texto } = crear({ respuesta: { status: 404, cuerpo: { codigo: 'ASSESSMENT_NO_ENCONTRADO', mensaje: 'crudo' } } });
      await cargar();
      expect(texto()).toContain('El assessment indicado no existe.');
      expect(texto()).not.toContain('crudo');
      expect(el.querySelector('app-step-indicator')).toBeNull();
      expect(el.querySelector('#nombre')).toBeNull();
      expect(texto()).not.toContain('Cargando…');
    });
  });

  describe('edición con el mismo asistente', () => {
    it('HU-R2-001 · Validación de datos: un nombre vacío impide avanzar y enfoca el campo', async () => {
      const { el, cargar, escribir, clic, pasoActual } = crear();
      await cargar();
      await escribir('nombre', '');
      await clic('Siguiente');
      expect(pasoActual()).toBe('1');
      expect(el.querySelector('#nombre-error')!.textContent).toContain('Ingresa el nombre.');
      expect(document.activeElement).toBe(el.querySelector('#nombre'));
    });

    it('HU-R2-001 · Edición de assessment: el paso 3 dice «Guardar cambios» y envía un único PUT /completo con ids y orden', async () => {
      const { el, cargar, escribir, clic, aPaso3, http, navegar } = crear();
      await cargar();
      await escribir('nombre', 'Algoritmos II');
      await escribir('tiempoLimiteMin', '90');
      await aPaso3();
      expect(el.querySelector('h2')!.textContent).toContain('Revisión y guardado');
      expect(el.querySelector('app-review-step')!.textContent).not.toContain('Guardar assessment');
      await clic('Guardar cambios');
      const p = http.expectOne(`${URL}/completo`);
      expect(p.request.method).toBe('PUT');
      expect(p.request.body.nombre).toBe('Algoritmos II');
      expect(p.request.body.tiempoLimiteMin).toBe(90);
      expect(p.request.body.preguntas.map((x: { id: string }) => x.id)).toEqual(['p1', 'p2']);
      expect(p.request.body.preguntas[0].casos.map((c: { id: string }) => c.id)).toEqual(['p1-k1', 'p1-k2']);
      expect(p.request.body.preguntas[0].lenguajes).toEqual([{ id: 1, plantillaCodigo: 'class Main {}' }]);
      expect(JSON.stringify(p.request.body)).not.toContain('cantidadPreguntas');
      p.flush(detalle());
      await Promise.resolve();
      expect(navegar).toHaveBeenCalledWith(['/administracion/assessments', 'a1'], { state: { exito: 'Assessment actualizado.' } });
    });

    it('al guardar descarta el borrador de edición', async () => {
      const { cargar, escribir, aPaso3, clic, http } = crear();
      await cargar();
      await escribir('nombre', 'Cambiado');
      expect(sessionStorage.getItem(CLAVE_EDICION)).not.toBeNull();
      await aPaso3();
      await clic('Guardar cambios');
      http.expectOne(`${URL}/completo`).flush(detalle());
      expect(sessionStorage.getItem(CLAVE_EDICION)).toBeNull();
    });

    it('impide el doble envío mientras guarda', async () => {
      const { cargar, aPaso3, clic, http } = crear();
      await cargar();
      await aPaso3();
      await clic('Guardar cambios');
      await clic('Guardar cambios');
      expect(http.match(`${URL}/completo`)).toHaveLength(1);
    });

    it('HU-R2-001 · Cancelar vuelve al detalle del assessment y descarta el borrador de edición', async () => {
      const { el, cargar, escribir, asentar } = crear();
      await cargar();
      await escribir('nombre', 'Cambiado');
      const cancelar = el.querySelector<HTMLAnchorElement>('a.cancelar')!;
      expect(cancelar.getAttribute('href')).toBe('/administracion/assessments/a1');
      vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
      cancelar.click();
      await asentar();
      expect(sessionStorage.getItem(CLAVE_EDICION)).toBeNull();
    });

    it('HU-R2-001 · Errores del PUT: ASSESSMENT_CON_ENVIOS se traduce y se queda en la pantalla', async () => {
      const { cargar, aPaso3, clic, http, asentar, texto, pasoActual } = crear();
      await cargar();
      await aPaso3();
      await clic('Guardar cambios');
      http.expectOne(`${URL}/completo`).flush({ codigo: 'ASSESSMENT_CON_ENVIOS', mensaje: 'crudo' }, { status: 409, statusText: 'x' });
      await asentar();
      expect(pasoActual()).toBe('3');
      expect(texto()).toContain('El assessment tiene envíos registrados');
      expect(texto()).not.toContain('crudo');
    });

    it('PREGUNTA_INCOMPLETA del servidor lleva a la pregunta indicada, como en la creación', async () => {
      const { el, cargar, aPaso3, clic, http, asentar, pasoActual, texto } = crear();
      await cargar();
      await aPaso3();
      await clic('Guardar cambios');
      http.expectOne(`${URL}/completo`).flush(
        { codigo: 'PREGUNTA_INCOMPLETA', mensaje: 'crudo', faltantes: ['La pregunta 2 no tiene casos ocultos.'] },
        { status: 400, statusText: 'x' },
      );
      await asentar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
      expect(texto()).toContain('Alguna pregunta está incompleta.');
      expect(texto()).toContain('La pregunta 2 no tiene casos ocultos.');
    });
  });

  describe('preguntas y casos dentro del asistente', () => {
    it('HU-R2-003 · Edición de pregunta: cambiar el título se envía con el id de la pregunta', async () => {
      const { cargar, clic, escribir, http, el } = crear();
      await cargar();
      await clic('Siguiente');
      await escribir('pregunta-titulo', 'Suma editada');
      expect(el.querySelector('.lateral')!.textContent).toContain('Suma editada');
      await clic('Siguiente');
      await clic('Guardar cambios');
      const cuerpo = http.expectOne(`${URL}/completo`).request.body;
      expect(cuerpo.preguntas[0]).toMatchObject({ id: 'p1', titulo: 'Suma editada' });
      expect(cuerpo.preguntas[1]).toMatchObject({ id: 'p2', titulo: 'Resta' });
    });

    it('HU-R2-003 · Eliminación de pregunta: la pregunta quitada no se envía y las demás conservan su id', async () => {
      const { cargar, clic, http, el, asentar } = crear();
      await cargar();
      await clic('Siguiente');
      el.querySelector<HTMLButtonElement>('button[aria-label="Eliminar pregunta 1"]')!.click();
      await asentar();
      await clic('Eliminar pregunta');
      await clic('Siguiente');
      await clic('Guardar cambios');
      const cuerpo = http.expectOne(`${URL}/completo`).request.body;
      expect(cuerpo.preguntas.map((p: { id: string }) => p.id)).toEqual(['p2']);
    });

    it('HU-R2-003 · Edición de casos de prueba: un caso quitado desaparece, uno modificado conserva su id y uno nuevo se envía sin id', async () => {
      const { cargar, clic, escribir, http, el, asentar } = crear();
      await cargar();
      await clic('Siguiente');
      el.querySelector<HTMLButtonElement>('button[aria-label="Quitar caso 1"]')!.click();
      await asentar();
      await escribir('caso-salida-p1-k2', '9');
      await clic('Agregar caso');
      const nueva = el.querySelectorAll<HTMLTextAreaElement>('app-casos-table textarea');
      const salidaNueva = nueva[nueva.length - 1];
      salidaNueva.value = '7';
      salidaNueva.dispatchEvent(new Event('input'));
      await asentar();
      await clic('Siguiente');
      await clic('Guardar cambios');
      const casos = http.expectOne(`${URL}/completo`).request.body.preguntas[0].casos;
      expect(casos).toHaveLength(2);
      expect(casos[0]).toMatchObject({ id: 'p1-k2', salidaEsperada: '9', esOculto: true });
      expect('id' in casos[1]).toBe(false);
      expect(casos[1].salidaEsperada).toBe('7');
    });

    it('una pregunta nueva agregada en el asistente se envía sin id y bloquea mientras esté incompleta', async () => {
      const { cargar, clic, http, el, texto } = crear();
      await cargar();
      await clic('Siguiente');
      await clic('Agregar pregunta');
      await clic('Siguiente');
      expect(texto()).toContain('Problemas que bloquean el guardado');
      expect(el.querySelector<HTMLButtonElement>('app-review-step app-button button')!.disabled).toBe(true);
      http.expectNone(`${URL}/completo`);
    });
  });

  describe('llegada desde el detalle del assessment', () => {
    it('HU-R2-003 · Editar una pregunta del detalle abre el paso de preguntas con esa pregunta seleccionada', async () => {
      const { el, cargar, pasoActual } = crear({ query: { paso: 'preguntas', pregunta: 'p2' } });
      await cargar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
      expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.value).toBe('Resta');
    });

    it('HU-R2-003 · Agregar pregunta desde el detalle abre el paso de preguntas con una pregunta nueva abierta', async () => {
      const { el, cargar, pasoActual } = crear({ query: { paso: 'preguntas', pregunta: 'nueva' } });
      await cargar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(3);
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 3');
      expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.value).toBe('');
    });

    it('una pregunta que no existe en la consulta deja seleccionada la primera', async () => {
      const { el, cargar, pasoActual } = crear({ query: { paso: 'preguntas', pregunta: 'zzz' } });
      await cargar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 1');
    });
  });

  describe('borrador de edición', () => {
    it('sin cambios sin guardar no muestra «Recuperamos tu borrador» ni guarda nada', async () => {
      const { cargar, texto } = crear();
      await cargar();
      expect(texto()).not.toContain('Recuperamos tu borrador');
      expect(sessionStorage.getItem(CLAVE_EDICION)).toBeNull();
    });

    it('un cambio se guarda aparte del borrador de creación y volver al valor original lo descarta', async () => {
      const { cargar, escribir } = crear();
      await cargar();
      await escribir('nombre', 'Otro');
      expect(JSON.parse(sessionStorage.getItem(CLAVE_EDICION)!).nombre).toBe('Otro');
      expect(sessionStorage.getItem(CLAVE_CREACION)).toBeNull();
      await escribir('nombre', 'Algoritmos');
      expect(sessionStorage.getItem(CLAVE_EDICION)).toBeNull();
    });

    it('con cambios sin guardar recupera el borrador, lo avisa y «Descartar borrador» vuelve al assessment original', async () => {
      sessionStorage.setItem(
        CLAVE_EDICION,
        JSON.stringify({ nombre: 'Sin guardar', descripcion: 'Lógica básica', tiempoLimiteMin: '60', preguntas: [] }),
      );
      const { el, cargar, clic, texto } = crear();
      await cargar();
      expect(texto()).toContain('Recuperamos tu borrador');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Sin guardar');
      await clic('Descartar borrador');
      expect(texto()).not.toContain('Recuperamos tu borrador');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Algoritmos');
      expect(sessionStorage.getItem(CLAVE_EDICION)).toBeNull();
    });

    it('un borrador idéntico al assessment guardado se ignora', async () => {
      sessionStorage.setItem(
        CLAVE_EDICION,
        JSON.stringify({
          nombre: 'Algoritmos',
          descripcion: 'Lógica básica',
          tiempoLimiteMin: '60',
          preguntas: [],
        }),
      );
      const { cargar, texto } = crear({ respuesta: detalle({ preguntas: [] }) });
      await cargar();
      expect(texto()).not.toContain('Recuperamos tu borrador');
    });

    it('con un borrador recuperado, «pregunta=nueva» no añade otra pregunta vacía', async () => {
      const base = detalle();
      const borrador = {
        nombre: 'Cambiado',
        descripcion: base.descripcion,
        tiempoLimiteMin: '60',
        preguntas: [],
      };
      sessionStorage.setItem(CLAVE_EDICION, JSON.stringify(borrador));
      const { el, cargar } = crear({ query: { paso: 'preguntas', pregunta: 'nueva' } });
      await cargar();
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(0);
    });
  });

  describe('assessment con envíos', () => {
    const conEnvios = () => detalle({ tieneEnvios: true });

    it('HU-R2-001 · Assessment con envíos: muestra el aviso y deja el tiempo deshabilitado', async () => {
      const { el, cargar, texto } = crear({ respuesta: conEnvios() });
      await cargar();
      expect(texto()).toContain('Con envíos registrados solo puedes editar el nombre y la descripción');
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.disabled).toBe(true);
      expect(el.querySelector<HTMLInputElement>('#nombre')!.disabled).toBe(false);
      expect(el.querySelector<HTMLTextAreaElement>('#descripcion')!.disabled).toBe(false);
    });

    it('sin envíos no muestra el aviso de restricción', async () => {
      const { cargar, texto } = crear();
      await cargar();
      expect(texto()).not.toContain('Con envíos registrados');
    });

    it('HU-R2-003 · Bloqueo con envíos: el paso de preguntas es de solo lectura, sin agregar, quitar, duplicar ni mover', async () => {
      const { el, cargar, clic } = crear({ respuesta: conEnvios() });
      await cargar();
      await clic('Siguiente');
      expect(el.querySelector('#agregar-pregunta')).toBeNull();
      expect(el.querySelector('.acciones')).toBeNull();
      expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.disabled).toBe(true);
      expect(el.querySelector('button.agregar-caso')).toBeNull();
      expect(el.querySelector('button[aria-label^="Quitar caso"]')).toBeNull();
    });

    it('HU-R2-001 · Assessment con envíos: el PUT se envía sin preguntas y con el mismo tiempo, aunque las preguntas estén incompletas', async () => {
      const { cargar, escribir, aPaso3, clic, http, texto } = crear({ respuesta: detalle({ tieneEnvios: true, preguntas: [] }) });
      await cargar();
      await escribir('descripcion', 'Nueva descripción');
      await aPaso3();
      expect(texto()).not.toContain('Agrega al menos una pregunta.');
      await clic('Guardar cambios');
      const cuerpo = http.expectOne(`${URL}/completo`).request.body;
      expect(cuerpo).toEqual({ nombre: 'Algoritmos', descripcion: 'Nueva descripción', tiempoLimiteMin: 60 });
    });

    it('con envíos, «pregunta=nueva» no agrega ninguna pregunta', async () => {
      const { el, cargar } = crear({ respuesta: conEnvios(), query: { paso: 'preguntas', pregunta: 'nueva' } });
      await cargar();
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(2);
    });

    it('un borrador recuperado nunca cambia el tiempo ni las preguntas de un assessment con envíos', async () => {
      sessionStorage.setItem(
        CLAVE_EDICION,
        JSON.stringify({ nombre: 'Solo nombre', descripcion: 'Lógica básica', tiempoLimiteMin: '5', preguntas: [] }),
      );
      const { el, cargar, clic } = crear({ respuesta: conEnvios() });
      await cargar();
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Solo nombre');
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.value).toBe('60');
      await clic('Siguiente');
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(2);
    });
  });
});
