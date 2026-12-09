import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { CARGADOR_POSTHOG, SessionRecordingService } from './session-recording.service';

const CONFIGURACION = '/api/presentacion/configuracion-grabacion';
const GRABACION = '/api/presentacion/asignaciones/as-1/grabacion';
const URL_REPLAY = 'https://ph.ejemplo.com/replay/s1';
const HABILITADA = { habilitada: true, host: 'https://ph.ejemplo.com', token: 'phc_ficticio' };

function crearSdk(urls: (string | undefined)[] = [URL_REPLAY]) {
  const sdk = {
    init: vi.fn((_token: string, opciones: { loaded?: (ph: unknown) => void }) => {
      opciones.loaded?.(sdk);
      return sdk;
    }),
    identify: vi.fn(),
    capture: vi.fn(),
    startSessionRecording: vi.fn(),
    stopSessionRecording: vi.fn(),
    opt_out_capturing: vi.fn(),
    opt_in_capturing: vi.fn(),
    reset: vi.fn(),
    get_session_replay_url: vi.fn(() => urls.shift() ?? ''),
  };
  return sdk;
}

function crear(sdk = crearSdk()) {
  const cargador = vi.fn(() => Promise.resolve({ default: sdk }));
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), { provide: CARGADOR_POSTHOG, useValue: cargador }],
  });
  const http = TestBed.inject(HttpTestingController);
  const servicio = TestBed.inject(SessionRecordingService);
  /** Arranca la grabación y responde la configuración; devuelve la promesa de inicio. */
  const arrancar = async (configuracion: object = HABILITADA) => {
    const promesa = servicio.iniciar('as-1');
    http.expectOne(CONFIGURACION).flush(configuracion);
    await vi.advanceTimersByTimeAsync(0);
    return promesa;
  };
  return { sdk, cargador, http, servicio, arrancar };
}

const pegado = (texto: string) => {
  const evento = new Event('paste', { bubbles: true });
  Object.defineProperty(evento, 'clipboardData', { value: { getData: () => texto } });
  document.body.dispatchEvent(evento);
};
const copiado = (texto: string) => {
  const evento = new Event('copy', { bubbles: true });
  Object.defineProperty(evento, 'clipboardData', { value: { getData: () => texto } });
  document.body.dispatchEvent(evento);
};
const visibilidad = (estado: 'hidden' | 'visible') => {
  Object.defineProperty(document, 'visibilityState', { value: estado, configurable: true });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('SessionRecordingService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    visibilidad('visible');
    vi.restoreAllMocks();
  });

  describe('inicio', () => {
    it('con la grabación deshabilitada no importa el SDK ni guarda ninguna URL', async () => {
      const { cargador, http, arrancar } = crear();
      await arrancar({ habilitada: false });
      expect(cargador).not.toHaveBeenCalled();
      http.expectNone(GRABACION);
      http.verify();
    });

    it('si la configuración falla, la evaluación sigue sin importar el SDK ni mostrar errores', async () => {
      const error = vi.spyOn(console, 'error');
      const { servicio, cargador, http } = crear();
      const promesa = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush({ codigo: 'ERROR_INTERNO' }, { status: 500, statusText: 'x' });
      await expect(promesa).resolves.toBeUndefined();
      expect(cargador).not.toHaveBeenCalled();
      expect(error).not.toHaveBeenCalled();
    });

    it('si está habilitada pero faltan el host o el token, no hace nada', async () => {
      const { cargador, arrancar } = crear();
      await arrancar({ habilitada: true, host: 'https://ph.ejemplo.com' });
      expect(cargador).not.toHaveBeenCalled();
    });

    it('inicializa el SDK con el token y el host recibidos y la configuración mínima de privacidad', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      expect(sdk.init).toHaveBeenCalledTimes(1);
      const [token, opciones] = sdk.init.mock.calls[0];
      expect(token).toBe('phc_ficticio');
      expect(opciones).toMatchObject({
        api_host: 'https://ph.ejemplo.com',
        autocapture: false,
        capture_pageview: false,
        persistence: 'memory',
        person_profiles: 'identified_only',
        disable_session_recording: false,
        session_recording: { maskAllInputs: false },
      });
      expect(sdk.startSessionRecording).toHaveBeenCalled();
    });

    it('no filtra navegadores automatizados, para que las pruebas de pantalla también se graben', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      const [, opciones] = sdk.init.mock.calls[0];
      expect(opciones).toMatchObject({ opt_out_useragent_filter: true });
    });

    it('identifica solo con el id de la asignación, sin datos personales', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      expect(sdk.identify).toHaveBeenCalledTimes(1);
      expect(sdk.identify).toHaveBeenCalledWith('as-1');
    });

    it('iniciar de nuevo mientras está activa no vuelve a inicializar el SDK', async () => {
      const { sdk, servicio, http, arrancar } = crear();
      await arrancar();
      await servicio.iniciar('as-1');
      http.expectNone(CONFIGURACION);
      expect(sdk.init).toHaveBeenCalledTimes(1);
    });

    it('iniciar dos veces seguidas antes de que cargue consulta la configuración una sola vez', async () => {
      const { sdk, servicio, http, arrancar } = crear();
      const segunda = servicio.iniciar('as-1');
      await arrancar();
      await segunda;
      http.expectNone(CONFIGURACION);
      expect(sdk.init).toHaveBeenCalledTimes(1);
    });
  });

  describe('URL de la grabación', () => {
    it('envía la URL una sola vez con PUT', async () => {
      const { sdk, http, arrancar } = crear();
      await arrancar();
      const p = http.expectOne(GRABACION);
      expect(p.request.method).toBe('PUT');
      expect(p.request.body).toEqual({ url: URL_REPLAY });
      p.flush(null, { status: 204, statusText: 'No Content' });
      await vi.advanceTimersByTimeAsync(10000);
      http.expectNone(GRABACION);
      expect(sdk.get_session_replay_url).toHaveBeenCalledTimes(1);
    });

    it('reintenta con espera hasta que la URL existe', async () => {
      const { sdk, http, arrancar } = crear(crearSdk(['', undefined, URL_REPLAY]));
      await arrancar();
      http.expectNone(GRABACION);
      await vi.advanceTimersByTimeAsync(5000);
      http.expectOne(GRABACION).flush(null, { status: 204, statusText: 'No Content' });
      expect(sdk.get_session_replay_url).toHaveBeenCalledTimes(3);
    });

    it('se rinde tras 5 intentos sin URL y no envía nada', async () => {
      const { sdk, http, arrancar } = crear(crearSdk([]));
      await arrancar();
      await vi.advanceTimersByTimeAsync(60000);
      expect(sdk.get_session_replay_url).toHaveBeenCalledTimes(5);
      http.expectNone(GRABACION);
    });

    it('ignora un error al guardar la URL', async () => {
      const error = vi.spyOn(console, 'error');
      const { http, servicio, arrancar } = crear();
      await arrancar();
      http.expectOne(GRABACION).flush({ codigo: 'URL_GRABACION_INVALIDA' }, { status: 400, statusText: 'x' });
      await vi.advanceTimersByTimeAsync(0);
      expect(error).not.toHaveBeenCalled();
      expect(() => servicio.detener()).not.toThrow();
    });

    it('si se detiene mientras espera la URL, no la envía', async () => {
      const { servicio, http, arrancar } = crear(crearSdk([]));
      await arrancar();
      servicio.detener();
      await vi.advanceTimersByTimeAsync(60000);
      expect(http.match(GRABACION)).toHaveLength(0);
    });
  });

  describe('eventos de integridad', () => {
    it('registra cuándo la pestaña se oculta y se muestra, sin propiedades', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      visibilidad('hidden');
      visibilidad('visible');
      expect(sdk.capture.mock.calls).toEqual([['pestana_oculta'], ['pestana_visible']]);
    });

    it('registra cuándo la ventana pierde y recupera el foco', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      window.dispatchEvent(new Event('blur'));
      window.dispatchEvent(new Event('focus'));
      expect(sdk.capture.mock.calls).toEqual([['ventana_sin_foco'], ['ventana_con_foco']]);
    });

    it('registra pegado y copiado con la longitud y la pregunta activa, nunca el contenido', async () => {
      const { sdk, servicio, arrancar } = crear();
      await arrancar();
      servicio.establecerPreguntaActiva('p1');
      pegado('hola mundo');
      copiado('abc');
      expect(sdk.capture.mock.calls).toEqual([
        ['texto_pegado', { longitud: 10, idPregunta: 'p1' }],
        ['texto_copiado', { longitud: 3, idPregunta: 'p1' }],
      ]);
      expect(JSON.stringify(sdk.capture.mock.calls)).not.toContain('hola mundo');
    });

    it('sin portapapeles disponible registra longitud cero y sin pregunta activa', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      document.body.dispatchEvent(new Event('paste', { bubbles: true }));
      expect(sdk.capture).toHaveBeenCalledWith('texto_pegado', { longitud: 0, idPregunta: null });
    });

    it('antes de iniciar no registra eventos', () => {
      const { sdk } = crear();
      visibilidad('hidden');
      pegado('x');
      expect(sdk.capture).not.toHaveBeenCalled();
    });

    it('el copiado sin portapapeles usa la longitud de la selección, o cero si no hay selección', async () => {
      const { sdk, arrancar } = crear();
      await arrancar();
      const seleccion = vi.spyOn(document, 'getSelection');
      seleccion.mockReturnValue({ toString: () => 'abcd' } as Selection);
      document.body.dispatchEvent(new Event('copy', { bubbles: true }));
      seleccion.mockReturnValue(null);
      document.body.dispatchEvent(new Event('copy', { bubbles: true }));
      expect(sdk.capture.mock.calls).toEqual([
        ['texto_copiado', { longitud: 4, idPregunta: null }],
        ['texto_copiado', { longitud: 0, idPregunta: null }],
      ]);
    });

    it('un fallo del SDK al registrar un evento no se propaga', async () => {
      const sdk = crearSdk();
      sdk.capture.mockImplementation(() => {
        throw new Error('bloqueado');
      });
      const { arrancar } = crear(sdk);
      await arrancar();
      expect(() => visibilidad('hidden')).not.toThrow();
    });
  });

  describe('detener', () => {
    it('detiene la grabación, desactiva la captura, reinicia la identidad y retira los listeners', async () => {
      const { sdk, servicio, arrancar } = crear();
      await arrancar();
      servicio.detener();
      expect(sdk.stopSessionRecording).toHaveBeenCalled();
      expect(sdk.opt_out_capturing).toHaveBeenCalled();
      expect(sdk.reset).toHaveBeenCalled();
      visibilidad('hidden');
      window.dispatchEvent(new Event('blur'));
      pegado('x');
      copiado('x');
      expect(sdk.capture).not.toHaveBeenCalled();
    });

    it('sin grabación activa no hace nada ni falla', () => {
      const { sdk, servicio } = crear();
      expect(() => servicio.detener()).not.toThrow();
      expect(sdk.stopSessionRecording).not.toHaveBeenCalled();
    });

    it('si se detiene antes de que cargue el SDK, nunca lo inicializa', async () => {
      const { sdk, servicio, http } = crear();
      const promesa = servicio.iniciar('as-1');
      servicio.detener();
      http.expectOne(CONFIGURACION).flush(HABILITADA);
      await promesa;
      expect(sdk.init).not.toHaveBeenCalled();
    });

    it('si se detiene mientras carga el SDK, no lo inicializa', async () => {
      const { sdk, servicio, cargador, http } = crear();
      let terminarCarga: (modulo: { default: typeof sdk }) => void = () => undefined;
      cargador.mockReturnValue(new Promise((resolver) => (terminarCarga = resolver)));
      const promesa = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush(HABILITADA);
      await vi.advanceTimersByTimeAsync(0);
      expect(cargador).toHaveBeenCalled();
      servicio.detener();
      terminarCarga({ default: sdk });
      await promesa;
      expect(sdk.init).not.toHaveBeenCalled();
    });

    it('al reanudar tras detener reutiliza el SDK: reactiva la captura sin inicializarlo de nuevo', async () => {
      const { sdk, servicio, http, arrancar } = crear();
      await arrancar();
      servicio.detener();
      const promesa = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush(HABILITADA);
      await promesa;
      expect(sdk.init).toHaveBeenCalledTimes(1);
      expect(sdk.opt_in_capturing).toHaveBeenCalled();
      expect(sdk.identify).toHaveBeenLastCalledWith('as-1');
      expect(sdk.startSessionRecording).toHaveBeenCalledTimes(2);
      visibilidad('hidden');
      expect(sdk.capture).toHaveBeenCalledWith('pestana_oculta');
    });

    it('un fallo del SDK al detener no se propaga', async () => {
      const sdk = crearSdk();
      sdk.stopSessionRecording.mockImplementation(() => {
        throw new Error('x');
      });
      const { servicio, arrancar } = crear(sdk);
      await arrancar();
      expect(() => servicio.detener()).not.toThrow();
    });
  });

  describe('resiliencia', () => {
    it('si el SDK no se puede cargar (bloqueador, red) no falla ni escribe errores', async () => {
      const error = vi.spyOn(console, 'error');
      const { servicio, cargador, http } = crear();
      cargador.mockRejectedValue(new Error('bloqueado'));
      const promesa = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush(HABILITADA);
      await expect(promesa).resolves.toBeUndefined();
      expect(error).not.toHaveBeenCalled();
      visibilidad('hidden');
    });

    it('si se detuvo mientras esperaba una configuración que luego falla, no altera el estado nuevo', async () => {
      const { servicio, http } = crear();
      const vieja = servicio.iniciar('as-1');
      servicio.detener();
      const nueva = servicio.iniciar('as-1');
      const [primera, segunda] = http.match(CONFIGURACION);
      primera.flush({ codigo: 'ERROR_INTERNO' }, { status: 500, statusText: 'x' });
      await vieja;
      segunda.flush({ habilitada: false });
      await nueva;
      const otra = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush({ habilitada: false });
      await expect(otra).resolves.toBeUndefined();
      expect(() => servicio.detener()).not.toThrow();
    });

    it('si la inicialización del SDK lanza un error, la evaluación continúa', async () => {
      const sdk = crearSdk();
      sdk.init.mockImplementation(() => {
        throw new Error('x');
      });
      const { servicio, http } = crear(sdk);
      const promesa = servicio.iniciar('as-1');
      http.expectOne(CONFIGURACION).flush(HABILITADA);
      await expect(promesa).resolves.toBeUndefined();
    });
  });
});
