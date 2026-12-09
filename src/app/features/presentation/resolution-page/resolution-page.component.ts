import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertMessageComponent } from '../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../shared/button/button.component';
import { TimerComponent } from '../../../shared/timer/timer.component';
import { ConfirmDialogComponent } from '../../../shared/confirm-dialog/confirm-dialog.component';
import { CodeEditorComponent } from '../../../shared/code-editor/code-editor.component';
import { TranslatedError, translateError } from '../../../core/error-translator';
import { DetalleAsignacion, ResultadoEjecucion, ResultadoEnvio } from '../models';
import { ResolutionPreguntasListComponent } from '../resolution-preguntas-list/resolution-preguntas-list.component';
import { LENGUAJE_EDITOR_POR_ID, plantillaInicial } from '../plantillas';
import { PresentationService } from '../presentation.service';
import { SessionRecordingService } from '../session-recording.service';
import { ExecutionResultComponent } from '../execution-result/execution-result.component';
import { EnvioResultComponent } from '../envio-result/envio-result.component';

const MENSAJE_TIEMPO_AGOTADO = 'El tiempo del assessment terminó.';
const MENSAJE_CODIGO_VACIO = 'Debes escribir una solución antes de ejecutar o enviar.';
/** Errores tras los cuales no tiene sentido seguir en la pantalla de resolución. */
const CODIGOS_QUE_VUELVEN_AL_LISTADO = new Set([
  'ASSESSMENT_NO_INICIADO',
  'ASIGNACION_NO_ENCONTRADA',
  'IDENTIFICADOR_INVALIDO',
]);

@Component({
  selector: 'app-resolution-page',
  imports: [AlertMessageComponent, ButtonComponent, TimerComponent, ConfirmDialogComponent, CodeEditorComponent, ResolutionPreguntasListComponent, ExecutionResultComponent, EnvioResultComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (detalle(); as asignacion) {
      <header class="encabezado">
        <h1>{{ asignacion.nombre }}</h1>
        <div class="indicadores">
          <app-timer [tiempoRestanteSegundos]="asignacion.tiempoRestanteSegundos" (tiempoAgotado)="alAgotarseElTiempo()" />
          <p class="puntaje">Puntaje acumulado: {{ asignacion.puntajeAcumulado }}</p>
        </div>
      </header>
    }
    @if (cargando()) {
      <p role="status" class="tenue">Cargando…</p>
    }
    <app-alert-message [mensaje]="aviso()" />
    @if (detalle(); as asignacion) {
      @if (asignacion.preguntas.length === 0) {
        <p class="vacio">Este assessment no tiene preguntas disponibles.</p>
      }
      <div class="cuerpo">
        <app-resolution-preguntas-list
          [preguntas]="asignacion.preguntas"
          [seleccionadaId]="pregunta()?.id ?? null"
          (seleccionar)="seleccionar($event)"
        />
        <section class="resolucion">
          @if (pregunta(); as actual) {
            <h2>{{ actual.orden }}. {{ actual.titulo }}</h2>
            <p class="enunciado">{{ actual.descripcion }}</p>
            <div class="casos-visibles">
              <h3>Casos de prueba visibles</h3>
              <ul>
                @for (caso of actual.casosVisibles; track $index) {
                  <li>
                    <span>Entrada: <code>{{ caso.entrada }}</code></span>
                    <span>Salida esperada: <code>{{ caso.salidaEsperada }}</code></span>
                  </li>
                }
              </ul>
            </div>
          }
          @if (lenguajeActual(); as lenguaje) {
            <div class="herramientas">
              <label for="lenguaje">Lenguaje</label>
              <select id="lenguaje" [disabled]="bloqueado()" (change)="elegirLenguaje($event)">
                @for (opcion of pregunta()!.lenguajes; track opcion.id) {
                  <option [value]="opcion.id" [selected]="opcion.id === lenguaje">{{ opcion.nombre }}</option>
                }
              </select>
            </div>
            <app-code-editor
              [codigo]="codigoActual()"
              [lenguaje]="lenguajeEditor()"
              [soloLectura]="tiempoAgotado()"
              (codigoCambia)="guardarCodigo($event)"
            />
          } @else if (pregunta()) {
            <p class="sin-lenguajes">Esta pregunta no tiene lenguajes disponibles.</p>
          }
          <div class="acciones">
            <app-button variante="secundario" [cargando]="accion() === 'ejecutando'" [deshabilitado]="!puedeActuar()" (click)="ejecutar()">
              Ejecutar
            </app-button>
            <app-button [cargando]="accion() === 'enviando'" [deshabilitado]="!puedeActuar()" (click)="enviar()">Enviar</app-button>
            <app-button
              #botonFinalizar
              class="finalizar"
              variante="secundario"
              [cargando]="finalizando() && sinResponder() === null"
              [deshabilitado]="!puedeFinalizar()"
              (click)="finalizar()"
            >
              Finalizar assessment
            </app-button>
          </div>
          @if (resultadoEjecucion() !== null || resultadoEnvio() !== null) {
            <div class="resultado" #regionResultado tabindex="-1" role="region" aria-label="Resultado">
              @if (resultadoEjecucion(); as resultado) {
                <app-execution-result [resultado]="resultado" />
              }
              @if (resultadoEnvio(); as resultado) {
                <app-envio-result [resultado]="resultado" />
              }
            </div>
          }
        </section>
      </div>
    }
    @if (sinResponder(); as cantidad) {
      <app-confirm-dialog
        titulo="Finalizar assessment"
        [mensaje]="mensajeConfirmacion(cantidad)"
        textoConfirmar="Finalizar de todos modos"
        textoCancelar="Cancelar"
        [procesando]="finalizando()"
        (confirmar)="confirmarFinalizacion()"
        (cancelar)="cancelarFinalizacion()"
      />
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-5); align-content: start; }
    .encabezado { position: sticky; top: 0; z-index: 5; padding-block: var(--espacio-2); background: var(--color-fondo); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    .tenue, .vacio { color: var(--color-texto-suave); }
    .indicadores { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-3) var(--espacio-5); }
    .puntaje { font-weight: 600; color: var(--color-marino-800); }
    .cuerpo { display: grid; grid-template-columns: 1fr; gap: var(--espacio-5); align-items: start; }
    .resolucion { display: grid; gap: var(--espacio-4); min-width: 0; }
    .enunciado { color: var(--color-texto-suave); white-space: pre-wrap; }
    .casos-visibles h3 { margin-bottom: var(--espacio-2); }
    .casos-visibles ul { display: grid; gap: var(--espacio-2); list-style: none; padding: 0; margin: 0; }
    .casos-visibles li { display: flex; flex-wrap: wrap; gap: var(--espacio-4); padding: var(--espacio-2) var(--espacio-3); background: var(--color-marino-50); border-radius: var(--radio-md); }
    code { font-family: ui-monospace, Menlo, Consolas, monospace; }
    .herramientas { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-3); }
    select { min-height: var(--alto-control); padding: 0 var(--espacio-3); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie); }
    .acciones { display: flex; flex-wrap: wrap; gap: var(--espacio-3); }
    .resultado:focus { outline: 0; }
    .finalizar { margin-left: auto; }
    .sin-lenguajes { color: var(--color-texto-suave); }
    @media (min-width: 1024px) { .cuerpo { grid-template-columns: minmax(200px, 260px) 1fr; gap: var(--espacio-5); } .encabezado { position: static; padding-block: 0; } }
    @media (max-width: 639px) { .acciones app-button { flex: 1 1 140px; } .finalizar { margin-left: 0; } }
  `,
})
export class ResolutionPageComponent {
  private readonly servicio = inject(PresentationService);
  private readonly grabacion = inject(SessionRecordingService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly regionResultado = viewChild<ElementRef<HTMLElement>>('regionResultado');
  private readonly botonFinalizar = viewChild('botonFinalizar', { read: ElementRef<HTMLElement> });
  private readonly idAsignacion = inject(ActivatedRoute).snapshot.paramMap.get('idAsignacion') ?? '';

  protected readonly detalle = signal<DetalleAsignacion | null>(null);
  protected readonly cargando = signal(true);
  protected readonly aviso = signal<string | null>(null);
  protected readonly tiempoAgotado = signal(false);
  protected readonly accion = signal<'ninguna' | 'ejecutando' | 'enviando'>('ninguna');
  protected readonly resultadoEjecucion = signal<ResultadoEjecucion | null>(null);
  protected readonly resultadoEnvio = signal<ResultadoEnvio | null>(null);
  protected readonly finalizando = signal(false);
  /** Cantidad de preguntas sin responder que el servidor pidió confirmar; abre el diálogo. */
  protected readonly sinResponder = signal<number | null>(null);
  private readonly preguntaElegida = signal<string | null>(null);
  private readonly lenguajePorPregunta = signal<Record<string, number>>({});
  private readonly codigos = signal<Record<string, string>>({});

  protected readonly pregunta = computed(() => {
    const preguntas = this.detalle()?.preguntas ?? [];
    return preguntas.find((p) => p.id === this.preguntaElegida()) ?? preguntas[0] ?? null;
  });
  protected readonly lenguajeActual = computed(() => {
    const actual = this.pregunta();
    if (actual === null || actual.lenguajes.length === 0) return null;
    const elegido = this.lenguajePorPregunta()[actual.id];
    return actual.lenguajes.some((l) => l.id === elegido) ? elegido : actual.lenguajes[0].id;
  });
  protected readonly lenguajeEditor = computed(() => LENGUAJE_EDITOR_POR_ID[this.lenguajeActual() ?? 0]);
  protected readonly codigoActual = computed(() => {
    const clave = this.clave();
    return clave === null ? '' : (this.codigos()[clave] ?? this.plantillaDe());
  });
  protected readonly bloqueado = computed(() => this.tiempoAgotado() || this.accion() !== 'ninguna');
  protected readonly puedeActuar = computed(() => this.lenguajeActual() !== null && !this.bloqueado());
  protected readonly puedeFinalizar = computed(() => !this.bloqueado() && !this.finalizando());

  constructor() {
    // La grabación solo existe dentro de esta página: se detiene al salir de ella.
    inject(DestroyRef).onDestroy(() => this.grabacion.detener());
    effect(() => this.grabacion.establecerPreguntaActiva(this.pregunta()?.id ?? null));
    this.servicio.obtenerDetalle(this.idAsignacion).subscribe({
      next: (d) => {
        this.cargando.set(false);
        this.recibirDetalle(d);
      },
      error: (e: unknown) => {
        this.cargando.set(false);
        this.manejarError(e);
      },
    });
  }

  protected seleccionar(id: string): void {
    this.preguntaElegida.set(id);
    this.resultadoEjecucion.set(null);
    this.resultadoEnvio.set(null);
  }

  protected elegirLenguaje(evento: Event): void {
    const actual = this.pregunta();
    if (actual === null) return;
    const id = Number((evento.target as HTMLSelectElement).value);
    this.lenguajePorPregunta.update((previo) => ({ ...previo, [actual.id]: id }));
    this.resultadoEjecucion.set(null);
    this.resultadoEnvio.set(null);
  }

  protected guardarCodigo(codigo: string): void {
    const clave = this.clave();
    if (clave !== null) this.codigos.update((previo) => ({ ...previo, [clave]: codigo }));
  }

  protected ejecutar(): void {
    const solicitud = this.prepararSolicitud();
    if (solicitud === null) return;
    this.accion.set('ejecutando');
    this.servicio.ejecutar(this.idAsignacion, solicitud.idPregunta, solicitud.cuerpo).subscribe({
      next: (resultado) => {
        this.accion.set('ninguna');
        this.resultadoEnvio.set(null);
        this.resultadoEjecucion.set(resultado);
        this.mostrarResultado();
        this.resincronizar(resultado.tiempoRestanteSegundos);
      },
      error: (e: unknown) => this.manejarError(e),
    });
  }

  protected enviar(): void {
    const solicitud = this.prepararSolicitud();
    if (solicitud === null) return;
    this.accion.set('enviando');
    this.servicio.enviar(this.idAsignacion, solicitud.idPregunta, solicitud.cuerpo).subscribe({
      next: (resultado) => {
        this.accion.set('ninguna');
        this.resultadoEjecucion.set(null);
        this.resultadoEnvio.set(resultado);
        this.registrarEnvio(solicitud.idPregunta, resultado);
        this.mostrarResultado();
        this.resincronizar(resultado.tiempoRestanteSegundos);
      },
      error: (e: unknown) => this.manejarError(e),
    });
  }

  /** Lleva la vista hasta el resultado y le da el foco, sin animación si el usuario prefiere menos movimiento. */
  private mostrarResultado(): void {
    afterNextRender(
      () => {
        const region = this.regionResultado()?.nativeElement;
        if (region === undefined) return;
        region.focus({ preventScroll: true });
        const reducir = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
        region.scrollIntoView?.({ behavior: reducir ? 'auto' : 'smooth', block: 'start' });
      },
      { injector: this.injector },
    );
  }

  /** El cronómetro solo anticipa el fin del tiempo: se bloquea la pantalla y se confirma con el servidor. */
  protected alAgotarseElTiempo(): void {
    this.tiempoAgotado.set(true);
    this.grabacion.detener();
    this.aviso.set(MENSAJE_TIEMPO_AGOTADO);
    this.sincronizar();
  }

  protected finalizar(): void {
    if (!this.puedeFinalizar()) return;
    this.aviso.set(null);
    this.pedirFinalizacion(false);
  }

  protected confirmarFinalizacion(): void {
    if (!this.finalizando()) this.pedirFinalizacion(true);
  }

  protected cancelarFinalizacion(): void {
    this.cerrarDialogo();
  }

  protected mensajeConfirmacion(cantidad: number): string {
    return cantidad === 1
      ? 'Tienes 1 pregunta sin responder. Si finalizas ahora, obtendrá puntaje cero.'
      : `Tienes ${cantidad} preguntas sin responder. Si finalizas ahora, obtendrán puntaje cero.`;
  }

  /** La plantilla del administrador manda; si no la definió, se usa la genérica del lenguaje. */
  private plantillaDe(): string {
    const lenguaje = this.lenguajeActual() ?? 0;
    const definida = this.pregunta()?.lenguajes.find((l) => l.id === lenguaje)?.plantillaCodigo;
    return definida ?? plantillaInicial(lenguaje);
  }

  private clave(): string | null {
    const pregunta = this.pregunta();
    const lenguaje = this.lenguajeActual();
    return pregunta === null || lenguaje === null ? null : `${pregunta.id}:${lenguaje}`;
  }

  private prepararSolicitud(): { idPregunta: string; cuerpo: { idLenguaje: number; codigo: string } } | null {
    const pregunta = this.pregunta();
    const lenguaje = this.lenguajeActual();
    if (!this.puedeActuar() || pregunta === null || lenguaje === null) return null;
    const codigo = this.codigoActual();
    if (codigo.trim() === '') {
      this.aviso.set(MENSAJE_CODIGO_VACIO);
      return null;
    }
    this.aviso.set(null);
    return { idPregunta: pregunta.id, cuerpo: { idLenguaje: lenguaje, codigo } };
  }

  private pedirFinalizacion(confirmar: boolean): void {
    this.finalizando.set(true);
    this.servicio.finalizar(this.idAsignacion, confirmar).subscribe({
      next: () => {
        this.grabacion.detener();
        this.irAResultados();
      },
      error: (e: unknown) => {
        this.finalizando.set(false);
        const traducido = translateError(e);
        if (!confirmar && traducido.codigo === 'CONFIRMACION_REQUERIDA' && traducido.preguntasSinResponder !== undefined) {
          this.sinResponder.set(traducido.preguntasSinResponder);
          return;
        }
        this.cerrarDialogo();
        this.manejarError(e);
      },
    });
  }

  private cerrarDialogo(): void {
    if (this.sinResponder() === null) return;
    this.sinResponder.set(null);
    afterNextRender(() => this.botonFinalizar()?.nativeElement.querySelector('button')?.focus(), { injector: this.injector });
  }

  /** Registra en pantalla el resultado de un envío: puntaje acumulado y estado de la pregunta enviada. */
  private registrarEnvio(idPregunta: string, resultado: ResultadoEnvio): void {
    this.detalle.update((actual) =>
      actual === null
        ? actual
        : {
            ...actual,
            puntajeAcumulado: resultado.puntajeAcumulado,
            preguntas: actual.preguntas.map((p) =>
              p.id === idPregunta ? { ...p, estado: 'Respondida', puntajeObtenido: resultado.puntaje } : p,
            ),
          },
    );
  }

  /** Usa el tiempo restante que trae la respuesta; si faltara, consulta el detalle como respaldo. */
  private resincronizar(tiempoRestanteSegundos: number | undefined): void {
    if (tiempoRestanteSegundos === undefined) {
      this.sincronizar();
      return;
    }
    this.detalle.update((actual) => (actual === null ? actual : { ...actual, tiempoRestanteSegundos }));
    this.concederTiempo(tiempoRestanteSegundos);
  }

  /** Vuelve a consultar el detalle: es la fuente de verdad del tiempo restante, el puntaje y el estado de las preguntas. */
  private sincronizar(): void {
    this.servicio.obtenerDetalle(this.idAsignacion).subscribe({
      next: (d) => this.recibirDetalle(d),
      error: (e: unknown) => {
        this.redirigirSiCorresponde(translateError(e));
      },
    });
  }

  private recibirDetalle(detalle: DetalleAsignacion): void {
    this.detalle.set(detalle);
    this.concederTiempo(detalle.tiempoRestanteSegundos);
    // Sin aceptación registrada (asignaciones anteriores) no se graba, pero la resolución no se bloquea.
    if (detalle.grabacionAceptada && detalle.estado === 'En curso' && !this.tiempoAgotado()) void this.grabacion.iniciar(this.idAsignacion);
  }

  private concederTiempo(tiempoRestanteSegundos: number): void {
    if (tiempoRestanteSegundos > 0) {
      this.tiempoAgotado.set(false);
      if (this.aviso() === MENSAJE_TIEMPO_AGOTADO) this.aviso.set(null);
    }
  }

  private manejarError(error: unknown): void {
    const traducido = translateError(error);
    this.accion.set('ninguna');
    if (this.redirigirSiCorresponde(traducido)) return;
    this.aviso.set(traducido.mensaje);
    if (traducido.codigo === 'TIEMPO_AGOTADO') {
      this.tiempoAgotado.set(true);
      this.grabacion.detener();
      this.sincronizar();
    }
  }

  /** Un assessment finalizado lleva a sus resultados; otros estados sin sentido para resolver, al listado. */
  private redirigirSiCorresponde(traducido: TranslatedError): boolean {
    if (traducido.codigo === 'ASSESSMENT_FINALIZADO') {
      this.irAResultados();
      return true;
    }
    if (CODIGOS_QUE_VUELVEN_AL_LISTADO.has(traducido.codigo)) {
      this.servicio.publicarAviso(traducido.mensaje);
      void this.router.navigate(['/presentacion']);
      return true;
    }
    return false;
  }

  private irAResultados(): void {
    void this.router.navigate(['/presentacion', this.idAsignacion, 'resultados']);
  }
}
