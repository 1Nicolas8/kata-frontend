import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { EditorLoader } from '../../../shared/code-editor/editor-loader';
import { EditorLoaderDouble } from '../../../shared/code-editor/editor-loader.double';
import { DetalleAsignacion } from '../models';
import { plantillaInicial } from '../plantillas';
import { PresentationService } from '../presentation.service';
import { SessionRecordingService } from '../session-recording.service';
import { ResolutionPageComponent } from './resolution-page.component';

const URL = '/api/presentacion/asignaciones/as-1';
const http409 = (codigo: string, mensaje = 'texto del servidor') => ({ body: { codigo, mensaje }, opciones: { status: 409, statusText: 'x' } });

function detalle(extra: Partial<DetalleAsignacion> = {}): DetalleAsignacion {
  return {
    id: 'as-1', nombre: 'Algoritmos básicos', descripcion: 'd', tiempoLimiteMin: 60, estado: 'En curso',
    fechaInicio: '2030-01-01T10:00:00.000Z', tiempoRestanteSegundos: 3540, puntajeAcumulado: 7, grabacionAceptada: false,
    preguntas: [
      {
        id: 'p1', orden: 1, titulo: 'Suma', descripcion: 'Suma dos números enteros.', puntaje: 10, estado: 'Sin responder', puntajeObtenido: 0,
        casosVisibles: [{ entrada: '2 3', salidaEsperada: '5' }],
        lenguajes: [{ id: 3, nombre: 'Python', plantillaCodigo: null }, { id: 1, nombre: 'Java', plantillaCodigo: null }],
      },
      {
        id: 'p2', orden: 2, titulo: 'Par', descripcion: 'Indica si es par.', puntaje: 10, estado: 'Respondida', puntajeObtenido: 7,
        casosVisibles: [{ entrada: '4', salidaEsperada: 'si' }],
        lenguajes: [{ id: 2, nombre: 'JavaScript', plantillaCodigo: null }],
      },
    ],
    ...extra,
  };
}

async function abrir(datos: DetalleAsignacion | null = detalle()) {
  const cargador = new EditorLoaderDouble();
  const grabacion = { iniciar: vi.fn().mockResolvedValue(undefined), detener: vi.fn(), establecerPreguntaActiva: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: SessionRecordingService, useValue: grabacion },
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: EditorLoader, useValue: cargador },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAsignacion: 'as-1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const servicio = TestBed.inject(PresentationService);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(ResolutionPageComponent);
  f.detectChanges();
  const el = f.nativeElement as HTMLElement;
  const estabilizar = async () => {
    await f.whenStable();
    f.detectChanges();
  };
  const boton = (texto: string) => [...el.querySelectorAll('button')].find((b) => b.textContent!.trim() === texto)!;
  if (datos) {
    http.expectOne(URL).flush(datos);
    await estabilizar();
  }
  const texto = () => el.textContent!.replace(/\s+/g, ' ');
  return { f, el, http, servicio, navegar, cargador, grabacion, estabilizar, boton, texto };
}

const casoOk = { entrada: '2 3', salidaEsperada: '5', salidaObtenida: '5', exitoso: true };
const resultadoEnvio = {
  tiempoRestanteSegundos: 3000,
  idEnvio: 'e1', estado: 'Calificado', porcentajeCasosExitosos: 100, puntaje: 10, preguntaCorrecta: true, casosEjecutados: 2,
  casosExitosos: 2, casosFallidos: 0, casosVisibles: [casoOk], casosOcultos: { total: 1, exitosos: 1 }, puntajeAcumulado: 17,
};

describe('ResolutionPageComponent', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
  });

  describe('detalle del assessment', () => {
    it('HU-R1-009 · Reanudación del assessment: consulta el detalle y muestra nombre, tiempo restante y puntaje acumulado', async () => {
      const { el, texto } = await abrir();
      expect(el.querySelector('h1')!.textContent).toContain('Algoritmos básicos');
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('59:00');
      expect(texto()).toContain('Puntaje acumulado: 7');
    });

    it('HU-R1-009 · Estado de las preguntas: indica Sin responder o Respondida y el puntaje obtenido', async () => {
      const { texto } = await abrir();
      expect(texto()).toContain('Sin responder');
      expect(texto()).toContain('Respondida');
      expect(texto()).toContain('7 / 10');
    });

    it('HU-R1-009 · Assessment finalizado: lo dirige a sus resultados', async () => {
      const { http, servicio, navegar } = await abrir(null);
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL).flush(e.body, e.opciones);
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
      expect(servicio.tomarAviso()).toBeNull();
    });

    it.each(['ASSESSMENT_NO_INICIADO', 'ASIGNACION_NO_ENCONTRADA'])(
      'el error %s lleva de vuelta al listado con el mensaje traducido',
      async (codigo) => {
        const { http, servicio, navegar } = await abrir(null);
        const e = http409(codigo);
        http.expectOne(URL).flush(e.body, e.opciones);
        expect(navegar).toHaveBeenCalledWith(['/presentacion']);
        expect(servicio.tomarAviso()).not.toBe('texto del servidor');
        expect(servicio.tomarAviso()).toBeNull();
      },
    );

    it('muestra el aviso en la pantalla si el detalle falla por otra razón', async () => {
      const { f, el, http, navegar } = await abrir(null);
      http.expectOne(URL).flush({ codigo: 'ERROR_INTERNO', mensaje: 'Error interno.' }, { status: 500, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Ocurrió un error inesperado.');
      expect(navegar).not.toHaveBeenCalled();
    });
  });

  describe('pregunta y editor', () => {
    it('muestra el enunciado y solo los casos de prueba visibles de la pregunta elegida', async () => {
      const { el, texto } = await abrir();
      expect(texto()).toContain('Suma dos números enteros.');
      const casos = el.querySelectorAll('.casos-visibles li');
      expect(casos).toHaveLength(1);
      expect(casos[0].textContent).toContain('2 3');
      expect(casos[0].textContent).toContain('5');
    });

    it('HU-R1-011 · Selección de lenguaje: el selector ofrece únicamente los lenguajes permitidos de la pregunta', async () => {
      const { el } = await abrir();
      const opciones = [...el.querySelectorAll<HTMLOptionElement>('select#lenguaje option')].map((o) => o.textContent!.trim());
      expect(opciones).toEqual(['Python', 'Java']);
      expect(el.querySelector('label[for="lenguaje"]')!.textContent).toContain('Lenguaje');
    });

    it('HU-R1-011 · Selección de lenguaje: carga la plantilla inicial del lenguaje elegido', async () => {
      const { el, f, cargador, estabilizar } = await abrir();
      expect(cargador.ultima.lenguaje).toBe('python');
      expect(cargador.ultima.codigo).toBe(plantillaInicial(3));
      const selector = el.querySelector<HTMLSelectElement>('select#lenguaje')!;
      selector.value = '1';
      selector.dispatchEvent(new Event('change'));
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.lenguaje).toBe('java');
      expect(cargador.ultima.codigo).toBe(plantillaInicial(1));
    });

    it('conserva el código escrito por pregunta y lenguaje mientras dura la pantalla', async () => {
      const { el, f, cargador, estabilizar } = await abrir();
      cargador.ultima.escribir('print("p1 python")');
      el.querySelectorAll<HTMLButtonElement>('app-resolution-preguntas-list button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.lenguaje).toBe('javascript');
      expect(cargador.ultima.codigo).toBe(plantillaInicial(2));
      cargador.ultima.escribir('console.log("p2")');
      el.querySelectorAll<HTMLButtonElement>('app-resolution-preguntas-list button')[0].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('print("p1 python")');
      el.querySelectorAll<HTMLButtonElement>('app-resolution-preguntas-list button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('console.log("p2")');
    });

    it('Plantilla del administrador: presente, es el código inicial del lenguaje', async () => {
      const datos = detalle();
      datos.preguntas[0].lenguajes[0] = { id: 3, nombre: 'Python', plantillaCodigo: 'def suma(a, b):\n    pass\n' };
      const { cargador } = await abrir(datos);
      expect(cargador.ultima.codigo).toBe('def suma(a, b):\n    pass\n');
    });

    it('Plantilla del administrador: ausente (null), usa la plantilla genérica de respaldo', async () => {
      const { cargador } = await abrir();
      expect(cargador.ultima.codigo).toBe(plantillaInicial(3));
    });

    it('Plantilla del administrador: cambiar de pregunta o de lenguaje no pisa lo escrito por el candidato', async () => {
      const datos = detalle();
      datos.preguntas[0].lenguajes[0] = { id: 3, nombre: 'Python', plantillaCodigo: '# plantilla admin' };
      const { el, f, cargador, estabilizar } = await abrir(datos);
      cargador.ultima.escribir('# mi solución');
      const selector = el.querySelector<HTMLSelectElement>('select#lenguaje')!;
      selector.value = '1';
      selector.dispatchEvent(new Event('change'));
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe(plantillaInicial(1));
      selector.value = '3';
      selector.dispatchEvent(new Event('change'));
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('# mi solución');
    });

    it('conserva el código de cada lenguaje por separado', async () => {
      const { el, f, cargador, estabilizar } = await abrir();
      cargador.ultima.escribir('# python');
      const selector = el.querySelector<HTMLSelectElement>('select#lenguaje')!;
      selector.value = '1';
      selector.dispatchEvent(new Event('change'));
      f.detectChanges();
      await estabilizar();
      selector.value = '3';
      selector.dispatchEvent(new Event('change'));
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('# python');
    });
  });

  describe('ejecutar', () => {
    it('HU-R1-011 · Ejecución exitosa: envía el código y muestra compilación exitosa con los casos visibles', async () => {
      const { f, el, http, cargador, boton, estabilizar, texto } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Ejecutar').click();
      f.detectChanges();
      const p = http.expectOne(`${URL}/preguntas/p1/ejecutar`);
      expect(p.request.body).toEqual({ idLenguaje: 3, codigo: 'print(5)' });
      p.flush({ compilacionExitosa: true, estado: 'Calificado', casos: [casoOk], tiempoRestanteSegundos: 3000 });
      await estabilizar();
      expect(texto()).toContain('Compilación exitosa');
      expect(el.querySelector('app-execution-result li')!.textContent).toContain('Aprobado');
    });

    it('mientras se ejecuta, el botón muestra carga y se impide el doble envío', async () => {
      const { f, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Ejecutar').click();
      f.detectChanges();
      expect(boton('Ejecutar').getAttribute('aria-busy')).toBe('true');
      expect(boton('Ejecutar').disabled).toBe(true);
      expect(boton('Enviar').disabled).toBe(true);
      boton('Ejecutar').click();
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [], tiempoRestanteSegundos: 3000 });
    });

    it('HU-R1-011 · Error de compilación: muestra el error con el mensaje del servidor', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http
        .expectOne(`${URL}/preguntas/p1/ejecutar`)
        .flush({ compilacionExitosa: false, estado: 'Error de compilación', mensajeError: 'línea 1: error', casos: [], tiempoRestanteSegundos: 3000 });
      f.detectChanges();
      expect(el.querySelector('app-execution-result .problema')!.textContent).toContain('línea 1: error');
    });

    it('HU-R1-011 · Código vacío: informa que debe escribir una solución e impide la ejecución', async () => {
      const { f, el, cargador, boton } = await abrir();
      cargador.ultima.escribir('   \n ');
      boton('Ejecutar').click();
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Debes escribir una solución antes de ejecutar o enviar.');
      boton('Enviar').click();
      f.detectChanges();
      // verify() de afterEach comprueba que no se hizo ninguna petición
    });

    it.each([
      ['LENGUAJE_NO_PERMITIDO_EN_PREGUNTA', 400, 'El lenguaje seleccionado no está permitido para esta pregunta.'],
      ['CODIGO_VACIO', 400, 'Debes escribir una solución antes de ejecutar o enviar.'],
      ['CODIGO_DEMASIADO_LARGO', 413, 'El código supera el tamaño máximo permitido de 100000 caracteres.'],
    ])('muestra traducido el error %s del servidor y libera los botones', async (codigo, status, mensaje) => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ codigo, mensaje: 'texto' }, { status, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain(mensaje);
      expect(boton('Ejecutar').disabled).toBe(false);
    });

    it('HU-R1-010 · Acciones fuera de tiempo: TIEMPO_AGOTADO informa, inhabilita acciones y, al confirmarse, lleva a los resultados', async () => {
      const { f, el, http, servicio, navegar, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http
        .expectOne(`${URL}/preguntas/p1/ejecutar`)
        .flush({ codigo: 'TIEMPO_AGOTADO', mensaje: 'texto' }, { status: 409, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('El tiempo del assessment terminó.');
      expect(boton('Ejecutar').disabled).toBe(true);
      expect(boton('Enviar').disabled).toBe(true);
      expect(cargador.ultima.soloLectura).toBe(true);
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL).flush(e.body, e.opciones);
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
      expect(servicio.tomarAviso()).toBeNull();
    });
  });

  describe('enviar', () => {
    it('HU-R1-012 · Envío y calificación: muestra el resultado y actualiza el puntaje acumulado y el estado de la pregunta', async () => {
      const { f, el, http, cargador, boton, estabilizar, texto } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Enviar').click();
      f.detectChanges();
      expect(boton('Enviar').getAttribute('aria-busy')).toBe('true');
      expect(boton('Ejecutar').disabled).toBe(true);
      const p = http.expectOne(`${URL}/preguntas/p1/enviar`);
      expect(p.request.body).toEqual({ idLenguaje: 3, codigo: 'print(5)' });
      p.flush(resultadoEnvio);
      await estabilizar();
      expect(texto()).toContain('Casos ocultos exitosos: 1 de 1');
      expect(texto()).toContain('Puntaje acumulado: 17');
      expect(el.querySelectorAll('app-resolution-preguntas-list li')[0].textContent).toContain('Respondida');
    });

    it('HU-R1-012 · Envío con error de compilación: muestra el error de compilación', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush({
        ...resultadoEnvio, estado: 'Error de compilación', mensajeError: 'línea 2: error', porcentajeCasosExitosos: 0, puntaje: 0,
        casosVisibles: [],
      });
      f.detectChanges();
      expect(el.querySelector('app-envio-result .problema')!.textContent).toContain('línea 2: error');
    });

    it('HU-R1-012 · Reenvío de respuesta: permite enviar de nuevo después de recibir el resultado', async () => {
      const { f, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      for (let i = 0; i < 2; i++) {
        boton('Enviar').click();
        http.expectOne(`${URL}/preguntas/p1/enviar`).flush(resultadoEnvio);
        f.detectChanges();
        expect(boton('Enviar').disabled).toBe(false);
      }
    });

    it('un envío con código vacío tampoco llama al servidor', async () => {
      const { f, el, cargador, boton } = await abrir();
      cargador.ultima.escribir('');
      boton('Enviar').click();
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Debes escribir una solución');
    });

    it('al cambiar de pregunta se limpian los resultados anteriores', async () => {
      const { f, el, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush(resultadoEnvio);
      f.detectChanges();
      expect(el.querySelector('app-envio-result')).not.toBeNull();
      el.querySelectorAll<HTMLButtonElement>('app-resolution-preguntas-list button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(el.querySelector('app-envio-result')).toBeNull();
    });

    it('si la respuesta no trae el tiempo restante consulta el detalle y, si esa consulta falla por un error ajeno al tiempo, conserva el resultado', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      const { tiempoRestanteSegundos: _omitido, ...sinTiempo } = resultadoEnvio;
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush(sinTiempo);
      http.expectOne(URL).flush({ codigo: 'ERROR_INTERNO', mensaje: 'm' }, { status: 500, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-envio-result')).not.toBeNull();
    });
  });

  describe('tiempo restante', () => {
    it('HU-R1-010 · Cuenta regresiva: se muestra en el detalle y en el editor de la pregunta', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, el } = await abrir(detalle({ tiempoRestanteSegundos: 100 }));
      expect(el.querySelector('app-timer')).not.toBeNull();
      vi.advanceTimersByTime(10_000);
      f.detectChanges();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('01:30');
    });

    it('HU-R1-010 · Tiempo agotado: inhabilita editor y acciones, avisa, confirma con el servidor, que finaliza el assessment, y lleva a los resultados', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, el, http, servicio, navegar, cargador, boton } = await abrir(detalle({ tiempoRestanteSegundos: 2 }));
      vi.advanceTimersByTime(2000);
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('El tiempo del assessment terminó.');
      expect(boton('Ejecutar').disabled).toBe(true);
      expect(boton('Enviar').disabled).toBe(true);
      expect(cargador.ultima.soloLectura).toBe(true);
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL).flush(e.body, e.opciones);
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
      expect(servicio.tomarAviso()).toBeNull();
    });

    it('si el servidor aún concede tiempo, el cronómetro se resincroniza y se reactivan las acciones', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, el, http, navegar, cargador, boton } = await abrir(detalle({ tiempoRestanteSegundos: 1 }));
      vi.advanceTimersByTime(1000);
      f.detectChanges();
      expect(boton('Enviar').disabled).toBe(true);
      http.expectOne(URL).flush(detalle({ tiempoRestanteSegundos: 30 }));
      f.detectChanges();
      expect(navegar).not.toHaveBeenCalled();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('00:30');
      expect(boton('Enviar').disabled).toBe(false);
      expect(cargador.ultima.soloLectura).toBe(false);
    });

    it('si el servidor no confirma el fin del tiempo por un error de red, mantiene las acciones inhabilitadas', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, http, navegar, boton } = await abrir(detalle({ tiempoRestanteSegundos: 1 }));
      vi.advanceTimersByTime(1000);
      f.detectChanges();
      http.expectOne(URL).flush(null, { status: 0, statusText: 'x' });
      f.detectChanges();
      expect(navegar).not.toHaveBeenCalled();
      expect(boton('Enviar').disabled).toBe(true);
    });
  });

  describe('resincronización sin consulta extra', () => {
    it('ejecutar resincroniza el cronómetro con tiempoRestanteSegundos sin consultar el detalle', async () => {
      const { f, el, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http
        .expectOne(`${URL}/preguntas/p1/ejecutar`)
        .flush({ compilacionExitosa: true, estado: 'Calificado', casos: [], tiempoRestanteSegundos: 1800 });
      f.detectChanges();
      await estabilizar();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('30:00');
    });

    it('enviar resincroniza el cronómetro, el puntaje acumulado y la pregunta sin consultar el detalle', async () => {
      const { f, el, http, cargador, boton, estabilizar, texto } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush({ ...resultadoEnvio, tiempoRestanteSegundos: 1500, puntaje: 8, puntajeAcumulado: 15 });
      f.detectChanges();
      await estabilizar();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('25:00');
      expect(texto()).toContain('Puntaje acumulado: 15');
      const primera = el.querySelectorAll('app-resolution-preguntas-list li')[0].textContent!;
      expect(primera).toContain('Respondida');
      expect(primera).toContain('8 / 10');
    });

    it('si ejecutar no trae el tiempo restante, conserva la consulta del detalle como respaldo', async () => {
      const { f, el, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [] });
      http.expectOne(URL).flush(detalle({ tiempoRestanteSegundos: 1234 }));
      f.detectChanges();
      await estabilizar();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('20:34');
    });

    it('si enviar no trae el tiempo restante, conserva la consulta del detalle como respaldo', async () => {
      const { f, el, http, cargador, boton, estabilizar, texto } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      const { tiempoRestanteSegundos: _omitido, ...sinTiempo } = resultadoEnvio;
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush(sinTiempo);
      http.expectOne(URL).flush(detalle({ puntajeAcumulado: 17 }));
      f.detectChanges();
      await estabilizar();
      expect(texto()).toContain('Puntaje acumulado: 17');
    });

    it('si la respuesta informa cero segundos restantes, confirma con el servidor y lleva a los resultados', async () => {
      const { f, http, navegar, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush({ ...resultadoEnvio, tiempoRestanteSegundos: 0 });
      f.detectChanges();
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL).flush(e.body, e.opciones);
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
    });
  });

  describe('finalizar', () => {
    const URL_FIN = `${URL}/finalizar`;
    const exito = { estado: 'Finalizada', fechaFin: '2030-01-01T10:45:00.000Z', preguntasSinResponder: 0, puntajeAcumulado: 17 };
    const pendientes = (n: number) => ({ codigo: 'CONFIRMACION_REQUERIDA', mensaje: 'texto crudo', preguntasSinResponder: n });
    const sinConfirmar = { status: 409, statusText: 'x' };

    it('HU-R1-014 · Finalización manual: llama a finalizar sin confirmar y lleva a los resultados', async () => {
      const { f, http, navegar, boton } = await abrir();
      boton('Finalizar assessment').click();
      f.detectChanges();
      const p = http.expectOne(URL_FIN);
      expect(p.request.body).toBeNull();
      p.flush(exito);
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
    });

    it('HU-R1-014 · Preguntas sin responder: indica cuántas faltan en un diálogo accesible y no finaliza todavía', async () => {
      const { f, el, http, navegar, boton, estabilizar } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      await estabilizar();
      const dialogo = el.querySelector('[role="dialog"]')!;
      expect(dialogo.textContent).toContain('2 preguntas sin responder');
      expect(dialogo.textContent).toContain('puntaje cero');
      expect(dialogo.textContent).not.toContain('texto crudo');
      expect(boton('Cancelar')).toBeDefined();
      expect(boton('Finalizar de todos modos')).toBeDefined();
      expect(navegar).not.toHaveBeenCalled();
    });

    it('con una sola pregunta sin responder usa el singular', async () => {
      const { f, el, http, boton } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(1), sinConfirmar);
      f.detectChanges();
      expect(el.querySelector('[role="dialog"]')!.textContent).toContain('1 pregunta sin responder');
      expect(el.querySelector('[role="dialog"]')!.textContent).not.toContain('1 preguntas');
    });

    it('HU-R1-014 · Preguntas sin responder: al confirmar reenvía con confirmar verdadero y lleva a los resultados', async () => {
      const { f, http, navegar, boton } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      boton('Finalizar de todos modos').click();
      f.detectChanges();
      const p = http.expectOne(URL_FIN);
      expect(p.request.body).toEqual({ confirmar: true });
      expect(boton('Finalizar de todos modos').getAttribute('aria-busy')).toBe('true');
      p.flush({ ...exito, preguntasSinResponder: 2 });
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
    });

    it('Cancelar cierra el diálogo sin finalizar y devuelve el foco al botón Finalizar assessment', async () => {
      const { f, el, http, boton, estabilizar } = await abrir();
      (document.activeElement as HTMLElement).blur();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      await estabilizar();
      boton('Cancelar').click();
      f.detectChanges();
      expect(el.querySelector('[role="dialog"]')).toBeNull();
      expect(document.activeElement).toBe(boton('Finalizar assessment'));
    });

    it('Escape cierra el diálogo sin finalizar', async () => {
      const { f, el, http, boton, estabilizar } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      await estabilizar();
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      f.detectChanges();
      expect(el.querySelector('[role="dialog"]')).toBeNull();
    });

    it('mientras se procesa la finalización se impide el doble clic', async () => {
      const { f, http, boton } = await abrir();
      boton('Finalizar assessment').click();
      f.detectChanges();
      expect(boton('Finalizar assessment').disabled).toBe(true);
      expect(boton('Finalizar assessment').getAttribute('aria-busy')).toBe('true');
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      expect(boton('Finalizar assessment').disabled).toBe(false);
    });

    it('un error de finalización se muestra traducido sin salir de la pantalla', async () => {
      const { f, el, http, navegar, boton } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush({ codigo: 'ERROR_INTERNO', mensaje: 'texto crudo' }, { status: 500, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Ocurrió un error inesperado.');
      expect(el.textContent).not.toContain('texto crudo');
      expect(navegar).not.toHaveBeenCalled();
      expect(boton('Finalizar assessment').disabled).toBe(false);
    });

    it('un error al confirmar cierra el diálogo y lo muestra traducido sin salir de la pantalla', async () => {
      const { f, el, http, navegar, boton } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush(pendientes(2), sinConfirmar);
      f.detectChanges();
      boton('Finalizar de todos modos').click();
      http.expectOne(URL_FIN).flush({ codigo: 'SIN_CODIGO', mensaje: 'x' }, { status: 0, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('[role="dialog"]')).toBeNull();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('No fue posible conectar con el servidor.');
      expect(navegar).not.toHaveBeenCalled();
    });

    it('si la confirmación llega sin la cantidad, muestra el mensaje traducido y no abre el diálogo', async () => {
      const { f, el, http, boton } = await abrir();
      boton('Finalizar assessment').click();
      http.expectOne(URL_FIN).flush({ codigo: 'CONFIRMACION_REQUERIDA', mensaje: 'texto crudo' }, sinConfirmar);
      f.detectChanges();
      expect(el.querySelector('[role="dialog"]')).toBeNull();
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Tienes preguntas sin responder.');
      expect(el.textContent).not.toContain('texto crudo');
    });

    it('HU-R1-014 · Assessment no modificable: si el servidor responde que ya finalizó, lleva a los resultados', async () => {
      const { f, http, navegar, boton } = await abrir();
      boton('Finalizar assessment').click();
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL_FIN).flush(e.body, e.opciones);
      f.detectChanges();
      expect(navegar).toHaveBeenCalledWith(['/presentacion', 'as-1', 'resultados']);
    });

    it('no se puede finalizar mientras se ejecuta o se envía código', async () => {
      const { f, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      f.detectChanges();
      expect(boton('Finalizar assessment').disabled).toBe(true);
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [], tiempoRestanteSegundos: 3000 });
      f.detectChanges();
      expect(boton('Finalizar assessment').disabled).toBe(false);
    });

    it('con el tiempo agotado el botón Finalizar assessment queda inhabilitado', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, http, boton } = await abrir(detalle({ tiempoRestanteSegundos: 1 }));
      vi.advanceTimersByTime(1000);
      f.detectChanges();
      expect(boton('Finalizar assessment').disabled).toBe(true);
      http.expectOne(URL).flush(null, { status: 0, statusText: 'x' });
    });
  });

  it('una pregunta sin lenguajes permitidos informa que no puede resolverse y no habilita acciones', async () => {
    const datos = detalle();
    datos.preguntas[0] = { ...datos.preguntas[0], lenguajes: [] };
    const { el, boton, texto } = await abrir(datos);
    expect(texto()).toContain('Esta pregunta no tiene lenguajes disponibles.');
    expect(el.querySelector('app-code-editor')).toBeNull();
    expect(boton('Ejecutar').disabled).toBe(true);
    expect(boton('Enviar').disabled).toBe(true);
  });

  it('un assessment sin preguntas no rompe la pantalla e informa que no hay preguntas', async () => {
    const { el, texto } = await abrir(detalle({ preguntas: [] }));
    expect(el.querySelector('app-code-editor')).toBeNull();
    expect(texto()).toContain('Este assessment no tiene preguntas disponibles.');
  });

  it('Pulido de Release 1 · muestra el estado de carga hasta recibir el detalle', async () => {
    const { f, el, http, estabilizar } = await abrir(null);
    expect(el.querySelector('[role="status"]')!.textContent).toContain('Cargando');
    http.expectOne(URL).flush(detalle());
    await estabilizar();
    f.detectChanges();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('Pulido de Release 1 · el estado de carga desaparece si el detalle falla', async () => {
    const { f, el, http } = await abrir(null);
    http.expectOne(URL).flush({ codigo: 'ERROR_INTERNO', mensaje: 'x' }, { status: 500, statusText: 'x' });
    f.detectChanges();
    expect(el.querySelector('[role="status"]')).toBeNull();
  });

  it('Pulido de Release 1 · el orden de tabulación sigue el orden visual y no usa tabindex positivo', async () => {
    const { el } = await abrir();
    const orden = [...el.querySelectorAll<HTMLElement>('button, select')]
      .filter((e) => !e.closest('app-code-editor'))
      .map((e) => (e.tagName === 'SELECT' ? 'select' : e.textContent!.trim().split('\n')[0].replace(/\s+/g, ' ').split(' ')[0]));
    expect(orden).toEqual(['1.', '2.', 'select', 'Ejecutar', 'Enviar', 'Finalizar']);
    expect([...el.querySelectorAll('[tabindex]')].every((e) => Number(e.getAttribute('tabindex')) <= 0)).toBe(true);
  });

  describe('visibilidad del resultado', () => {
    const desplazar = vi.fn();
    beforeEach(() => {
      desplazar.mockClear();
      HTMLElement.prototype.scrollIntoView = desplazar;
    });
    afterEach(() => {
      delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      vi.restoreAllMocks();
    });

    it('HU-R1-011 · Ejecución: tras pulsar Ejecutar la vista se desplaza hasta el resultado y este recibe el foco', async () => {
      const { f, el, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Ejecutar').click();
      f.detectChanges();
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [casoOk], tiempoRestanteSegundos: 3000 });
      await estabilizar();
      const region = el.querySelector<HTMLElement>('.resultado')!;
      expect(region.contains(el.querySelector('app-execution-result'))).toBe(true);
      expect(region.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(region);
      expect(desplazar).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    });

    it('HU-R1-012 · Envío: tras pulsar Enviar la vista se desplaza hasta el resultado y este recibe el foco', async () => {
      const { f, el, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Enviar').click();
      f.detectChanges();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush(resultadoEnvio);
      await estabilizar();
      const region = el.querySelector<HTMLElement>('.resultado')!;
      expect(region.contains(el.querySelector('app-envio-result'))).toBe(true);
      expect(document.activeElement).toBe(region);
      expect(desplazar).toHaveBeenCalledTimes(1);
    });

    it('con prefers-reduced-motion el desplazamiento es inmediato, sin animación', async () => {
      vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta.includes('prefers-reduced-motion') }));
      const { f, http, cargador, boton, estabilizar } = await abrir();
      cargador.ultima.escribir('print(5)');
      boton('Ejecutar').click();
      f.detectChanges();
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [casoOk], tiempoRestanteSegundos: 3000 });
      await estabilizar();
      expect(desplazar).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
      vi.unstubAllGlobals();
    });

    it('el foco programático en el resultado no dibuja anillo', async () => {
      await abrir();
      const css = [...document.querySelectorAll('style')].map((e) => e.textContent ?? '').join('\n');
      expect(css).toMatch(/\.resultado[^{]*:focus[^{]*\{[^}]*outline:\s*0/);
    });
  });

  describe('grabación de la sesión', () => {
    it('Reanudación: si el detalle trae la grabación aceptada y está En curso, inicia la grabación de la asignación', async () => {
      const { grabacion } = await abrir(detalle({ grabacionAceptada: true }));
      expect(grabacion.iniciar).toHaveBeenCalledWith('as-1');
    });

    it('Asignaciones anteriores: sin aceptación registrada no graba y la resolución no se bloquea', async () => {
      const { grabacion, boton, el } = await abrir(detalle({ grabacionAceptada: false }));
      expect(grabacion.iniciar).not.toHaveBeenCalled();
      expect(el.querySelector('[aria-live]')!.textContent!.trim()).toBe('');
      expect(boton('Enviar').disabled).toBe(false);
    });

    it('no inicia la grabación si la asignación no está En curso', async () => {
      const { grabacion } = await abrir(detalle({ grabacionAceptada: true, estado: 'Pendiente' }));
      expect(grabacion.iniciar).not.toHaveBeenCalled();
    });

    it('informa al servicio de la pregunta activa y la actualiza al cambiar de pregunta', async () => {
      const { grabacion, el, estabilizar } = await abrir(detalle({ grabacionAceptada: true }));
      expect(grabacion.establecerPreguntaActiva).toHaveBeenLastCalledWith('p1');
      [...el.querySelectorAll('button')].find((b) => b.textContent!.includes('Par'))!.click();
      await estabilizar();
      expect(grabacion.establecerPreguntaActiva).toHaveBeenLastCalledWith('p2');
    });

    it('detiene la grabación al finalizar el assessment', async () => {
      const { f, http, grabacion, boton } = await abrir(detalle({ grabacionAceptada: true }));
      boton('Finalizar assessment').click();
      f.detectChanges();
      http.expectOne(`${URL}/finalizar`).flush({ estado: 'Finalizada', fechaFin: '2030-01-01T10:45:00.000Z', preguntasSinResponder: 0, puntajeAcumulado: 17 });
      expect(grabacion.detener).toHaveBeenCalled();
    });

    it('detiene la grabación cuando se agota el tiempo', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, http, grabacion } = await abrir(detalle({ grabacionAceptada: true, tiempoRestanteSegundos: 2 }));
      expect(grabacion.detener).not.toHaveBeenCalled();
      vi.advanceTimersByTime(2000);
      f.detectChanges();
      expect(grabacion.detener).toHaveBeenCalled();
      const e = http409('ASSESSMENT_FINALIZADO');
      http.expectOne(URL).flush(e.body, e.opciones);
    });

    it('detiene la grabación si el servidor responde TIEMPO_AGOTADO', async () => {
      const { f, http, grabacion, boton } = await abrir(detalle({ grabacionAceptada: true }));
      boton('Enviar').click();
      f.detectChanges();
      http
        .expectOne(`${URL}/preguntas/p1/enviar`)
        .flush({ codigo: 'TIEMPO_AGOTADO', mensaje: 'texto' }, { status: 409, statusText: 'x' });
      expect(grabacion.detener).toHaveBeenCalled();
      http.expectOne(URL).flush(detalle({ grabacionAceptada: true }));
    });

    it('detiene la grabación al salir de la página de resolución', async () => {
      const { f, grabacion } = await abrir(detalle({ grabacionAceptada: true }));
      f.destroy();
      expect(grabacion.detener).toHaveBeenCalled();
    });
  });
});
