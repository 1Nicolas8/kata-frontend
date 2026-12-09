import { Injectable, InjectionToken, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PresentationService } from './presentation.service';

/** Parte del SDK de PostHog que usa la aplicación; permite doblarlo en las pruebas. */
export interface SdkGrabacion {
  init(token: string, opciones: Record<string, unknown>): unknown;
  identify(idDistinto: string): void;
  capture(evento: string, propiedades?: Record<string, unknown>): unknown;
  startSessionRecording(): void;
  stopSessionRecording(): void;
  opt_out_capturing(): void;
  opt_in_capturing(): void;
  reset(): void;
  get_session_replay_url(): string | undefined;
}

/** Carga perezosa del SDK: queda en un chunk aparte, fuera del bundle inicial. */
export const CARGADOR_POSTHOG = new InjectionToken<() => Promise<{ default: SdkGrabacion }>>('CARGADOR_POSTHOG', {
  providedIn: 'root',
  factory: () => () => import('posthog-js') as unknown as Promise<{ default: SdkGrabacion }>,
});

const INTENTOS_URL = 5;
const ESPERA_URL_MS = 1500;

const esperar = (ms: number) => new Promise<void>((resolver) => setTimeout(resolver, ms));

type Estado = 'inactivo' | 'iniciando' | 'activo';

/**
 * Graba la sesión de resolución con PostHog. Toda falla (red, bloqueador, SDK) se traga:
 * la grabación nunca debe afectar la resolución del assessment.
 */
@Injectable({ providedIn: 'root' })
export class SessionRecordingService {
  private readonly presentacion = inject(PresentationService);
  private readonly cargador = inject(CARGADOR_POSTHOG);
  private estado: Estado = 'inactivo';
  private generacion = 0;
  private sdk: SdkGrabacion | null = null;
  private inicializado = false;
  private preguntaActiva: string | null = null;
  private retirarListeners: (() => void) | null = null;

  /** Inicia (o reanuda) la grabación; es idempotente mientras esté iniciando o activa. */
  async iniciar(idAsignacion: string): Promise<void> {
    if (this.estado !== 'inactivo') return;
    this.estado = 'iniciando';
    const mia = ++this.generacion;
    try {
      const configuracion = await firstValueFrom(this.presentacion.obtenerConfiguracionGrabacion());
      if (mia !== this.generacion) return;
      if (!configuracion.habilitada || !configuracion.host || !configuracion.token) {
        this.estado = 'inactivo';
        return;
      }
      this.sdk ??= (await this.cargador()).default;
      if (mia !== this.generacion) return;
      this.arrancarSdk(this.sdk, configuracion.host, configuracion.token, idAsignacion);
      this.estado = 'activo';
      this.escucharEventos(this.sdk);
      void this.publicarUrl(this.sdk, idAsignacion, mia);
    } catch {
      if (mia === this.generacion) this.estado = 'inactivo';
    }
  }

  /** Detiene la grabación y retira los listeners; sin grabación activa no hace nada. */
  detener(): void {
    const anterior = this.estado;
    this.generacion++;
    this.estado = 'inactivo';
    this.retirarListeners?.();
    this.retirarListeners = null;
    if (anterior !== 'activo' || this.sdk === null) return;
    try {
      this.sdk.stopSessionRecording();
      this.sdk.opt_out_capturing();
      this.sdk.reset();
    } catch {
      // Un fallo del SDK no debe afectar la resolución.
    }
  }

  establecerPreguntaActiva(idPregunta: string | null): void {
    this.preguntaActiva = idPregunta;
  }

  private arrancarSdk(sdk: SdkGrabacion, host: string, token: string, idAsignacion: string): void {
    if (this.inicializado) {
      sdk.opt_in_capturing();
      sdk.identify(idAsignacion);
    } else {
      sdk.init(token, {
        api_host: host,
        autocapture: false,
        capture_pageview: false,
        persistence: 'memory',
        person_profiles: 'identified_only',
        disable_session_recording: false,
        // Sin este valor PostHog descarta los eventos de navegadores automatizados (Playwright, Cypress).
        opt_out_useragent_filter: true,
        // El código del editor debe verse y esa pantalla no tiene campos sensibles.
        session_recording: { maskAllInputs: false },
        // Identificador opaco: nunca nombre, correo ni datos personales.
        loaded: (instancia: SdkGrabacion) => instancia.identify(idAsignacion),
      });
      this.inicializado = true;
    }
    sdk.startSessionRecording();
  }

  /** Solo metadatos: nunca el contenido de lo pegado ni de lo copiado. */
  private escucharEventos(sdk: SdkGrabacion): void {
    const capturar = (evento: string, propiedades?: Record<string, unknown>) => {
      try {
        if (propiedades === undefined) sdk.capture(evento);
        else sdk.capture(evento, propiedades);
      } catch {
        // Un fallo del SDK no debe afectar la resolución.
      }
    };
    const longitud = (evento: Event) =>
      (evento as ClipboardEvent).clipboardData?.getData('text/plain')?.length ?? document.getSelection()?.toString().length ?? 0;
    const alCambiarVisibilidad = () => capturar(document.visibilityState === 'hidden' ? 'pestana_oculta' : 'pestana_visible');
    const alPerderFoco = () => capturar('ventana_sin_foco');
    const alRecuperarFoco = () => capturar('ventana_con_foco');
    const alPegar = (e: Event) => capturar('texto_pegado', { longitud: longitud(e), idPregunta: this.preguntaActiva });
    const alCopiar = (e: Event) => capturar('texto_copiado', { longitud: longitud(e), idPregunta: this.preguntaActiva });

    document.addEventListener('visibilitychange', alCambiarVisibilidad);
    window.addEventListener('blur', alPerderFoco);
    window.addEventListener('focus', alRecuperarFoco);
    document.addEventListener('paste', alPegar, true);
    document.addEventListener('copy', alCopiar, true);
    this.retirarListeners = () => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      window.removeEventListener('blur', alPerderFoco);
      window.removeEventListener('focus', alRecuperarFoco);
      document.removeEventListener('paste', alPegar, true);
      document.removeEventListener('copy', alCopiar, true);
    };
  }

  /** Obtiene la URL de la grabación (con reintentos breves) y la envía una vez; ignora cualquier error. */
  private async publicarUrl(sdk: SdkGrabacion, idAsignacion: string, generacion: number): Promise<void> {
    try {
      for (let intento = 1; intento <= INTENTOS_URL; intento++) {
        if (generacion !== this.generacion) return;
        const url = sdk.get_session_replay_url();
        if (url) {
          await firstValueFrom(this.presentacion.guardarUrlGrabacion(idAsignacion, url));
          return;
        }
        if (intento < INTENTOS_URL) await esperar(ESPERA_URL_MS);
      }
    } catch {
      // Sin la URL la evaluación continúa igual.
    }
  }
}
