import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { BorradorAssessment, BorradorPregunta, crearCasoVacio, crearPreguntaVacia } from '../assessment-wizard/draft';
import { NewAssessmentPageComponent } from './new-assessment-page.component';

const URL = '/api/administracion/assessments';
const CLAVE_BORRADOR = 'kata.borrador-assessment';

const preguntaCompleta = (titulo: string, extra: Partial<BorradorPregunta> = {}): BorradorPregunta => ({
  ...crearPreguntaVacia(), titulo, descripcion: `Enunciado de ${titulo}`, puntaje: '10', lenguajes: [1, 3],
  plantillas: { 1: 'class Main {}' },
  casos: [
    { ...crearCasoVacio(), entrada: '2 3', salidaEsperada: '5' },
    { ...crearCasoVacio(), salidaEsperada: '0', esOculto: true },
  ],
  ...extra,
});
const borradorCompleto = (preguntas = [preguntaCompleta('Suma'), preguntaCompleta('Resta')]): BorradorAssessment => ({
  nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: '60', preguntas,
});
const sembrar = (borrador: BorradorAssessment) => sessionStorage.setItem(CLAVE_BORRADOR, JSON.stringify(borrador));

function crear() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const f = TestBed.createComponent(NewAssessmentPageComponent);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const asentar = async () => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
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
  const titulos = () => [...el.querySelectorAll('h2')].map((h) => h.textContent!.trim());
  const texto = () => el.textContent!.replace(/\s+/g, ' ');
  const aPaso3 = async () => {
    await clic('Siguiente');
    await clic('Siguiente');
  };
  return { f, el, http, asentar, boton, clic, escribir, pasoActual, titulos, texto, aPaso3 };
}

describe('NewAssessmentPageComponent', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  describe('estructura del asistente', () => {
    it('muestra el título, el indicador de tres pasos y el paso 1 con foco en el progreso accesible', () => {
      const { el, pasoActual, titulos } = crear();
      expect(el.querySelector('h1')!.textContent).toContain('Crear assessment');
      expect(el.querySelectorAll('app-step-indicator li')).toHaveLength(3);
      expect(pasoActual()).toBe('1');
      expect(titulos()).toEqual(['Datos básicos']);
    });

    it('en el primer paso no hay «Anterior» y ofrece cancelar sin enviar nada', () => {
      const { el, boton } = crear();
      expect(boton('Anterior')).toBeUndefined();
      expect(boton('Siguiente')).toBeDefined();
      expect(el.querySelector('a.cancelar')!.getAttribute('href')).toBe('/administracion/assessments');
    });
  });

  describe('paso 1 · datos básicos', () => {
    it('HU-R1-004 · Campos obligatorios: «Siguiente» con campos omitidos informa cada uno, no avanza y enfoca el primero', async () => {
      const { clic, pasoActual, el } = crear();
      await clic('Siguiente');
      expect(pasoActual()).toBe('1');
      expect(el.querySelector('#nombre-error')!.textContent).toContain('Ingresa el nombre.');
      expect(el.querySelector('#descripcion-error')!.textContent).toContain('Ingresa la descripción.');
      expect(el.querySelector('#tiempoLimiteMin-error')!.textContent).toContain('Ingresa el tiempo límite en minutos.');
      expect(document.activeElement).toBe(el.querySelector('#nombre'));
    });

    it('HU-R1-004 · Campos obligatorios: solo señala los que faltan y enfoca el primero que falta', async () => {
      const { clic, escribir, el } = crear();
      await escribir('nombre', 'Algoritmos');
      await escribir('tiempoLimiteMin', '60');
      await clic('Siguiente');
      expect(el.querySelector('#nombre-error')!.textContent!.trim()).toBe('');
      expect(el.querySelector('#descripcion-error')!.textContent).toContain('Ingresa la descripción.');
      expect(document.activeElement).toBe(el.querySelector('#descripcion'));
    });

    it('HU-R1-004 · Valores numéricos inválidos: un tiempo menor o igual a cero impide avanzar', async () => {
      const { clic, escribir, pasoActual, el } = crear();
      await escribir('nombre', 'n');
      await escribir('descripcion', 'd');
      await escribir('tiempoLimiteMin', '0');
      await clic('Siguiente');
      expect(pasoActual()).toBe('1');
      expect(el.querySelector('#tiempoLimiteMin-error')!.textContent).toContain('Ingresa un número entero entre 1 y 600.');
      expect(document.activeElement).toBe(el.querySelector('#tiempoLimiteMin'));
    });

    it('con datos válidos avanza al paso de preguntas y mueve el foco a su encabezado', async () => {
      const { clic, escribir, pasoActual, titulos, el } = crear();
      await escribir('nombre', 'Algoritmos');
      await escribir('descripcion', 'Lógica');
      await escribir('tiempoLimiteMin', '60');
      await clic('Siguiente');
      expect(pasoActual()).toBe('2');
      expect(titulos()).toEqual(['Preguntas']);
      expect(document.activeElement).toBe(el.querySelector('h2'));
    });

    it('los atajos de tiempo rellenan el campo', async () => {
      const { el, asentar } = crear();
      el.querySelectorAll<HTMLButtonElement>('button.atajo')[3].click();
      await asentar();
      expect(el.querySelector<HTMLInputElement>('#tiempoLimiteMin')!.value).toBe('90');
    });
  });

  describe('navegación y borrador en memoria', () => {
    it('«Anterior» y los pasos del indicador vuelven atrás conservando lo escrito', async () => {
      sembrar(borradorCompleto());
      const { clic, pasoActual, el, aPaso3, asentar } = crear();
      await aPaso3();
      expect(pasoActual()).toBe('3');
      await clic('Anterior');
      expect(pasoActual()).toBe('2');
      el.querySelector<HTMLButtonElement>('app-step-indicator button')!.click();
      await asentar();
      expect(pasoActual()).toBe('1');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Algoritmos');
    });

    it('el recuadro de lo que falta de una pregunta nueva aparece solo tras intentar avanzar del paso de preguntas', async () => {
      sembrar({ ...borradorCompleto([preguntaCompleta('Suma')]), preguntas: [{ ...preguntaCompleta('Suma'), titulo: '', descripcion: '', puntaje: '', lenguajes: [], casos: [] }] });
      const { clic, el } = crear();
      await clic('Siguiente');
      expect(el.querySelector('app-pregunta-editor .resumen')).toBeNull();
      await clic('Siguiente');
      await clic('Anterior');
      expect(el.querySelector('app-pregunta-editor .resumen')!.textContent).toContain('Falta:');
    });

    it('al ir y volver entre pasos se conservan las preguntas y su edición', async () => {
      sembrar(borradorCompleto());
      const { clic, escribir, el } = crear();
      await clic('Siguiente');
      await clic('Siguiente');
      await clic('Anterior');
      await escribir('pregunta-titulo', 'Suma editada');
      await clic('Anterior');
      await clic('Siguiente');
      expect(el.querySelector<HTMLInputElement>('#pregunta-titulo')!.value).toBe('Suma editada');
      expect(el.querySelectorAll('ol.lista > li')).toHaveLength(2);
    });

    it('conserva el borrador en sessionStorage a medida que se edita', async () => {
      const { escribir } = crear();
      await escribir('nombre', 'Algoritmos');
      expect(JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR)!).nombre).toBe('Algoritmos');
    });

    it('sin borrador previo no muestra el aviso de recuperación', () => {
      expect(crear().texto()).not.toContain('Recuperamos tu borrador');
    });

    it('ante una recarga recupera el borrador, lo avisa y precarga los campos', () => {
      sembrar(borradorCompleto());
      const { el, texto } = crear();
      expect(texto()).toContain('Recuperamos tu borrador');
      expect(el.querySelector('[role="status"]')!.textContent).toContain('Recuperamos tu borrador');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Algoritmos');
    });

    it('«Descartar borrador» vacía el formulario, quita el aviso y elimina lo guardado', async () => {
      sembrar(borradorCompleto());
      const { clic, el, texto } = crear();
      await clic('Descartar borrador');
      expect(texto()).not.toContain('Recuperamos tu borrador');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('');
      expect(sessionStorage.getItem(CLAVE_BORRADOR)).toBeNull();
    });

    it('tras descartar el borrador, volver a escribir no vuelve a mostrar el aviso', async () => {
      sembrar(borradorCompleto());
      const { clic, escribir, texto } = crear();
      await clic('Descartar borrador');
      await escribir('nombre', 'Nuevo');
      expect(texto()).not.toContain('Recuperamos tu borrador');
    });

    it('si sessionStorage falla el asistente sigue funcionando en memoria', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('bloqueado');
      });
      const { escribir, el } = crear();
      await escribir('nombre', 'Algoritmos');
      expect(el.querySelector<HTMLInputElement>('#nombre')!.value).toBe('Algoritmos');
    });

    it('nada se envía al servidor durante los pasos', async () => {
      sembrar(borradorCompleto());
      const { http, aPaso3 } = crear();
      await aPaso3();
      expect(() => http.expectNone(URL)).not.toThrow();
    });
  });

  describe('paso 3 · revisión y guardado', () => {
    it('HU-R1-006 · Casos mínimos por pregunta: lista los problemas que bloquean y deshabilita el guardado con su motivo', async () => {
      sembrar(borradorCompleto([preguntaCompleta('Suma'), preguntaCompleta('Resta', { casos: [] })]));
      const { aPaso3, el, boton, texto } = crear();
      await aPaso3();
      const problemas = [...el.querySelectorAll('ul.problemas li')].map((li) => li.textContent!.trim());
      expect(problemas).toEqual(['Pregunta 2: falta al menos un caso visible.', 'Pregunta 2: falta al menos un caso oculto.']);
      expect(boton('Guardar assessment').disabled).toBe(true);
      expect(texto()).toContain('Resuelve los 2 problemas indicados para poder guardar.');
    });

    it('un problema de la pregunta lleva a esa pregunta y enfoca su campo', async () => {
      sembrar(borradorCompleto([preguntaCompleta('Suma'), preguntaCompleta('Resta', { lenguajes: [] })]));
      const { aPaso3, el, asentar, pasoActual } = crear();
      await aPaso3();
      el.querySelector<HTMLButtonElement>('ul.problemas button.problema')!.click();
      await asentar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
      expect(document.activeElement).toBe(el.querySelector('#pregunta-lenguajes'));
    });

    it('un problema de los datos básicos lleva al paso 1 y enfoca el campo', async () => {
      sembrar(borradorCompleto());
      const { f, aPaso3, el, asentar, pasoActual } = crear();
      await aPaso3();
      // Por la interfaz los datos básicos inválidos no llegan al paso 3; se simula un borrador alterado.
      f.debugElement.children[0].componentInstance['irAProblema']({ texto: 'Ingresa el nombre.', paso: 1, campo: 'nombre', clavePregunta: null });
      await asentar();
      expect(pasoActual()).toBe('1');
      expect(document.activeElement).toBe(el.querySelector('#nombre'));
    });

    it('sin preguntas el problema lleva al botón de agregar pregunta', async () => {
      sembrar(borradorCompleto([]));
      const { aPaso3, el, asentar, pasoActual } = crear();
      await aPaso3();
      el.querySelector<HTMLButtonElement>('ul.problemas button.problema')!.click();
      await asentar();
      expect(pasoActual()).toBe('2');
      expect(document.activeElement).toBe(el.querySelector('#agregar-pregunta'));
    });

    it('un problema de plantilla abre la pestaña de ese lenguaje', async () => {
      sembrar(borradorCompleto([preguntaCompleta('Suma', { plantillas: { 3: 'a'.repeat(20001) } })]));
      const { aPaso3, el, asentar } = crear();
      await aPaso3();
      el.querySelector<HTMLButtonElement>('ul.problemas button.problema')!.click();
      await asentar();
      expect(document.activeElement).toBe(el.querySelector('#plantilla-3'));
    });

    const respuesta = {
      id: 'a1', nombre: 'Algoritmos', descripcion: 'Lógica básica', tiempoLimiteMin: 60, cantidadPreguntas: 2, activo: true,
      preguntas: [{ id: 'p1', orden: 1 }, { id: 'p2', orden: 2 }],
    };
    const preguntaSolicitada = (titulo: string) => ({
      titulo, descripcion: `Enunciado de ${titulo}`, puntaje: 10,
      lenguajes: [{ id: 1, plantillaCodigo: 'class Main {}' }, { id: 3 }],
      casos: [{ entrada: '2 3', salidaEsperada: '5', esOculto: false }, { salidaEsperada: '0', esOculto: true }],
    });

    it('HU-R1-004 · Creación completa del assessment: guarda todo en una sola petición', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      const p = http.expectOne(URL);
      expect(p.request.method).toBe('POST');
      expect(p.request.body).toEqual({
        nombre: 'Algoritmos',
        descripcion: 'Lógica básica',
        tiempoLimiteMin: 60,
        preguntas: [preguntaSolicitada('Suma'), preguntaSolicitada('Resta')],
      });
      p.flush(respuesta, { status: 201, statusText: 'Created' });
    });

    it('al guardar con éxito muestra la confirmación con «Asignar a candidatos» y «Volver al listado», y borra el borrador', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, el, texto, asentar } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      http.expectOne(URL).flush(respuesta, { status: 201, statusText: 'Created' });
      await asentar();
      expect(el.querySelector('h2')!.textContent).toContain('Assessment creado');
      expect(texto()).toContain('Algoritmos');
      expect(el.querySelector('app-step-indicator')).toBeNull();
      const asignar = [...el.querySelectorAll('a')].find((a) => a.textContent!.trim() === 'Asignar a candidatos')!;
      expect(asignar.getAttribute('href')).toBe('/administracion/assessments/a1#asignacion');
      const volver = [...el.querySelectorAll('a')].find((a) => a.textContent!.trim() === 'Volver al listado')!;
      expect(volver.getAttribute('href')).toBe('/administracion/assessments');
      expect(sessionStorage.getItem(CLAVE_BORRADOR)).toBeNull();
      expect(document.activeElement).toBe(el.querySelector('h2'));
    });

    it('mientras guarda no permite un doble envío y muestra el estado de carga', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, boton } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      expect(boton('Guardar assessment').disabled).toBe(true);
      expect(boton('Guardar assessment').getAttribute('aria-busy')).toBe('true');
      boton('Guardar assessment').click();
      http.expectOne(URL).flush(respuesta, { status: 201, statusText: 'Created' });
    });

    it('PREGUNTA_INCOMPLETA del servidor se traduce y lleva a la pregunta indicada', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, el, asentar, pasoActual, texto } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      http.expectOne(URL).flush(
        { codigo: 'PREGUNTA_INCOMPLETA', mensaje: 'crudo', faltantes: ['La pregunta 2 no tiene casos ocultos.'] },
        { status: 400, statusText: 'x' },
      );
      await asentar();
      expect(pasoActual()).toBe('2');
      expect(el.querySelector('app-pregunta-editor h3')!.textContent).toContain('Pregunta 2');
      expect(texto()).toContain('Alguna pregunta está incompleta.');
      expect(texto()).toContain('La pregunta 2 no tiene casos ocultos.');
      expect(texto()).not.toContain('crudo');
    });

    it('un error del servidor sin pregunta indicada se muestra en la revisión y permite reintentar', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, el, asentar, pasoActual, boton } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      http.expectOne(URL).flush(
        { codigo: 'CANTIDAD_PREGUNTAS_INCONSISTENTE', mensaje: 'crudo' },
        { status: 400, statusText: 'x' },
      );
      await asentar();
      expect(pasoActual()).toBe('3');
      expect(el.querySelector('app-review-step app-alert-message')!.textContent).toContain('La cantidad de preguntas no coincide');
      expect(boton('Guardar assessment').disabled).toBe(false);
      await clic('Guardar assessment');
      http.expectOne(URL).flush(respuesta, { status: 201, statusText: 'Created' });
      await asentar();
      expect(el.querySelector('h2')!.textContent).toContain('Assessment creado');
    });

    it('un fallo sin forma de error del backend nunca expone su contenido', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, texto, asentar } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      http.expectOne(URL).flush('<html>traza at Object.<anonymous></html>', { status: 500, statusText: 'x' });
      await asentar();
      expect(texto()).toContain('Ocurrió un error inesperado.');
      expect(texto()).not.toContain('traza');
    });

    it('con la plantilla demasiado larga el servidor informa el límite', async () => {
      sembrar(borradorCompleto());
      const { aPaso3, clic, http, texto, asentar } = crear();
      await aPaso3();
      await clic('Guardar assessment');
      http.expectOne(URL).flush({ codigo: 'PLANTILLA_DEMASIADO_LARGA', mensaje: 'crudo' }, { status: 400, statusText: 'x' });
      await asentar();
      expect(texto()).toContain('Una plantilla de código supera el máximo de 20000 caracteres.');
    });
  });
});
