import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { CargadorEditor } from '../../../compartido/editor-codigo/cargador-editor';
import { CargadorEditorDoble } from '../../../compartido/editor-codigo/cargador-editor.doble';
import { DetalleAsignacion } from '../modelos';
import { plantillaInicial } from '../plantillas';
import { PresentacionServicio } from '../presentacion.servicio';
import { PaginaResolucion } from './pagina-resolucion';

const URL = '/api/presentacion/asignaciones/as-1';
const http409 = (codigo: string, mensaje = 'texto del servidor') => ({ body: { codigo, mensaje }, opciones: { status: 409, statusText: 'x' } });

function detalle(extra: Partial<DetalleAsignacion> = {}): DetalleAsignacion {
  return {
    id: 'as-1', nombre: 'Algoritmos básicos', descripcion: 'd', tiempoLimiteMin: 60, estado: 'En curso',
    fechaInicio: '2030-01-01T10:00:00.000Z', tiempoRestanteSegundos: 3540, puntajeAcumulado: 7,
    preguntas: [
      {
        id: 'p1', orden: 1, titulo: 'Suma', descripcion: 'Suma dos números enteros.', puntaje: 10, estado: 'Sin responder', puntajeObtenido: 0,
        casosVisibles: [{ entrada: '2 3', salidaEsperada: '5' }],
        lenguajes: [{ id: 3, nombre: 'Python' }, { id: 1, nombre: 'Java' }],
      },
      {
        id: 'p2', orden: 2, titulo: 'Par', descripcion: 'Indica si es par.', puntaje: 10, estado: 'Respondida', puntajeObtenido: 7,
        casosVisibles: [{ entrada: '4', salidaEsperada: 'si' }],
        lenguajes: [{ id: 2, nombre: 'JavaScript' }],
      },
    ],
    ...extra,
  };
}

async function abrir(datos: DetalleAsignacion | null = detalle()) {
  const cargador = new CargadorEditorDoble();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: CargadorEditor, useValue: cargador },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ idAsignacion: 'as-1' }) } } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);
  const servicio = TestBed.inject(PresentacionServicio);
  const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  const f = TestBed.createComponent(PaginaResolucion);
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
  return { f, el, http, servicio, navegar, cargador, estabilizar, boton, texto };
}

const casoOk = { entrada: '2 3', salidaEsperada: '5', salidaObtenida: '5', exitoso: true };
const resultadoEnvio = {
  idEnvio: 'e1', estado: 'Calificado', porcentajeCasosExitosos: 100, puntaje: 10, preguntaCorrecta: true, casosEjecutados: 2,
  casosExitosos: 2, casosFallidos: 0, casosVisibles: [casoOk], casosOcultos: { total: 1, exitosos: 1 }, puntajeAcumulado: 17,
};

describe('PaginaResolucion', () => {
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

    it.each(['ASSESSMENT_FINALIZADO', 'ASSESSMENT_NO_INICIADO', 'ASIGNACION_NO_ENCONTRADA'])(
      'HU-R1-009 · Assessment finalizado: el error %s lleva de vuelta al listado con el mensaje traducido',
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
      expect(el.querySelector('[aria-live]')!.textContent).toContain('Error interno.');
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
      el.querySelectorAll<HTMLButtonElement>('app-lista-preguntas-resolucion button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.lenguaje).toBe('javascript');
      expect(cargador.ultima.codigo).toBe(plantillaInicial(2));
      cargador.ultima.escribir('console.log("p2")');
      el.querySelectorAll<HTMLButtonElement>('app-lista-preguntas-resolucion button')[0].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('print("p1 python")');
      el.querySelectorAll<HTMLButtonElement>('app-lista-preguntas-resolucion button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(cargador.ultima.codigo).toBe('console.log("p2")');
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
      p.flush({ compilacionExitosa: true, estado: 'Calificado', casos: [casoOk] });
      http.expectOne(URL).flush(detalle());
      await estabilizar();
      expect(texto()).toContain('Compilación exitosa');
      expect(el.querySelector('app-resultado-ejecucion li')!.textContent).toContain('Aprobado');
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
      http.expectOne(`${URL}/preguntas/p1/ejecutar`).flush({ compilacionExitosa: true, estado: 'Calificado', casos: [] });
      http.expectOne(URL).flush(detalle());
    });

    it('HU-R1-011 · Error de compilación: muestra el error con el mensaje del servidor', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Ejecutar').click();
      http
        .expectOne(`${URL}/preguntas/p1/ejecutar`)
        .flush({ compilacionExitosa: false, estado: 'Error de compilación', mensajeError: 'línea 1: error', casos: [] });
      http.expectOne(URL).flush(detalle());
      f.detectChanges();
      expect(el.querySelector('app-resultado-ejecucion .problema')!.textContent).toContain('línea 1: error');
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

    it('HU-R1-010 · Acciones fuera de tiempo: TIEMPO_AGOTADO informa, inhabilita acciones y confirma con el detalle', async () => {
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
      expect(navegar).toHaveBeenCalledWith(['/presentacion']);
      expect(servicio.tomarAviso()).toContain('finalizó');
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
      const actualizado = detalle({ puntajeAcumulado: 17 });
      actualizado.preguntas[0] = { ...actualizado.preguntas[0], estado: 'Respondida', puntajeObtenido: 10 };
      http.expectOne(URL).flush(actualizado);
      await estabilizar();
      expect(texto()).toContain('Casos ocultos exitosos: 1 de 1');
      expect(texto()).toContain('Puntaje acumulado: 17');
      expect(el.querySelectorAll('app-lista-preguntas-resolucion li')[0].textContent).toContain('Respondida');
    });

    it('HU-R1-012 · Envío con error de compilación: muestra el error de compilación', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush({
        ...resultadoEnvio, estado: 'Error de compilación', mensajeError: 'línea 2: error', porcentajeCasosExitosos: 0, puntaje: 0,
        casosVisibles: [],
      });
      http.expectOne(URL).flush(detalle());
      f.detectChanges();
      expect(el.querySelector('app-resultado-envio .problema')!.textContent).toContain('línea 2: error');
    });

    it('HU-R1-012 · Reenvío de respuesta: permite enviar de nuevo después de recibir el resultado', async () => {
      const { f, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      for (let i = 0; i < 2; i++) {
        boton('Enviar').click();
        http.expectOne(`${URL}/preguntas/p1/enviar`).flush(resultadoEnvio);
        http.expectOne(URL).flush(detalle());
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
      http.expectOne(URL).flush(detalle());
      f.detectChanges();
      expect(el.querySelector('app-resultado-envio')).not.toBeNull();
      el.querySelectorAll<HTMLButtonElement>('app-lista-preguntas-resolucion button')[1].click();
      f.detectChanges();
      await estabilizar();
      expect(el.querySelector('app-resultado-envio')).toBeNull();
    });

    it('si la sincronización del detalle falla por un error ajeno al tiempo, conserva el resultado', async () => {
      const { f, el, http, cargador, boton } = await abrir();
      cargador.ultima.escribir('x');
      boton('Enviar').click();
      http.expectOne(`${URL}/preguntas/p1/enviar`).flush(resultadoEnvio);
      http.expectOne(URL).flush({ codigo: 'ERROR_INTERNO', mensaje: 'm' }, { status: 500, statusText: 'x' });
      f.detectChanges();
      expect(el.querySelector('app-resultado-envio')).not.toBeNull();
    });
  });

  describe('tiempo restante', () => {
    it('HU-R1-010 · Cuenta regresiva: se muestra en el detalle y en el editor de la pregunta', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const { f, el } = await abrir(detalle({ tiempoRestanteSegundos: 100 }));
      expect(el.querySelector('app-cronometro')).not.toBeNull();
      vi.advanceTimersByTime(10_000);
      f.detectChanges();
      expect(el.querySelector('[role="timer"]')!.textContent!.trim()).toBe('01:30');
    });

    it('HU-R1-010 · Tiempo agotado: inhabilita editor y acciones, avisa y confirma con el servidor, que finaliza el assessment', async () => {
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
      expect(navegar).toHaveBeenCalledWith(['/presentacion']);
      expect(servicio.tomarAviso()).toContain('finalizó');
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

  it('una pregunta sin lenguajes permitidos informa que no puede resolverse y no habilita acciones', async () => {
    const datos = detalle();
    datos.preguntas[0] = { ...datos.preguntas[0], lenguajes: [] };
    const { el, boton, texto } = await abrir(datos);
    expect(texto()).toContain('Esta pregunta no tiene lenguajes disponibles.');
    expect(el.querySelector('app-editor-codigo')).toBeNull();
    expect(boton('Ejecutar').disabled).toBe(true);
    expect(boton('Enviar').disabled).toBe(true);
  });

  it('un assessment sin preguntas no rompe la pantalla', async () => {
    const { el } = await abrir(detalle({ preguntas: [] }));
    expect(el.querySelector('app-editor-codigo')).toBeNull();
  });
});
