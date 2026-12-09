import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Aviso } from '../../../compartido/aviso/aviso';
import { Boton } from '../../../compartido/boton/boton';
import { Cronometro } from '../../../compartido/cronometro/cronometro';
import { EditorCodigo } from '../../../compartido/editor-codigo/editor-codigo';
import { traducirError } from '../../../nucleo/traductor-errores';
import { DetalleAsignacion, ResultadoEjecucion as ResultadoEjecucionModelo, ResultadoEnvio as ResultadoEnvioModelo } from '../modelos';
import { ListaPreguntasResolucion } from '../lista-preguntas-resolucion/lista-preguntas-resolucion';
import { LENGUAJE_EDITOR_POR_ID, plantillaInicial } from '../plantillas';
import { PresentacionServicio } from '../presentacion.servicio';
import { ResultadoEjecucion } from '../resultado-ejecucion/resultado-ejecucion';
import { ResultadoEnvio } from '../resultado-envio/resultado-envio';

const MENSAJE_TIEMPO_AGOTADO = 'El tiempo del assessment terminó.';
const MENSAJE_CODIGO_VACIO = 'Debes escribir una solución antes de ejecutar o enviar.';
/** Errores tras los cuales no tiene sentido seguir en la pantalla de resolución. */
const CODIGOS_QUE_VUELVEN_AL_LISTADO = new Set([
  'ASSESSMENT_FINALIZADO',
  'ASSESSMENT_NO_INICIADO',
  'ASIGNACION_NO_ENCONTRADA',
  'IDENTIFICADOR_INVALIDO',
]);

@Component({
  selector: 'app-pagina-resolucion',
  imports: [Aviso, Boton, Cronometro, EditorCodigo, ListaPreguntasResolucion, ResultadoEjecucion, ResultadoEnvio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (detalle(); as asignacion) {
      <header class="encabezado">
        <h1>{{ asignacion.nombre }}</h1>
        <div class="indicadores">
          <app-cronometro [tiempoRestanteSegundos]="asignacion.tiempoRestanteSegundos" (tiempoAgotado)="alAgotarseElTiempo()" />
          <p class="puntaje">Puntaje acumulado: {{ asignacion.puntajeAcumulado }}</p>
        </div>
      </header>
    }
    <app-aviso [mensaje]="aviso()" />
    @if (detalle(); as asignacion) {
      <div class="cuerpo">
        <app-lista-preguntas-resolucion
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
            <app-editor-codigo
              [codigo]="codigoActual()"
              [lenguaje]="lenguajeEditor()"
              [soloLectura]="tiempoAgotado()"
              (codigoCambia)="guardarCodigo($event)"
            />
          } @else if (pregunta()) {
            <p class="sin-lenguajes">Esta pregunta no tiene lenguajes disponibles.</p>
          }
          <div class="acciones">
            <app-boton variante="secundario" [cargando]="accion() === 'ejecutando'" [deshabilitado]="!puedeActuar()" (click)="ejecutar()">
              Ejecutar
            </app-boton>
            <app-boton [cargando]="accion() === 'enviando'" [deshabilitado]="!puedeActuar()" (click)="enviar()">Enviar</app-boton>
          </div>
          @if (resultadoEjecucion(); as resultado) {
            <app-resultado-ejecucion [resultado]="resultado" />
          }
          @if (resultadoEnvio(); as resultado) {
            <app-resultado-envio [resultado]="resultado" />
          }
        </section>
      </div>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); align-content: start; }
    .encabezado { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--espacio-4); }
    h1 { font-size: 1.5rem; }
    .indicadores { display: flex; align-items: center; gap: var(--espacio-5); }
    .puntaje { font-weight: 600; color: var(--color-marino-800); }
    .cuerpo { display: grid; grid-template-columns: minmax(200px, 260px) 1fr; gap: var(--espacio-5); align-items: start; }
    .resolucion { display: grid; gap: var(--espacio-4); min-width: 0; }
    .enunciado { color: var(--color-texto-suave); white-space: pre-wrap; }
    .casos-visibles h3 { font-size: 0.95rem; margin-bottom: var(--espacio-2); }
    .casos-visibles ul { display: grid; gap: var(--espacio-2); list-style: none; padding: 0; margin: 0; }
    .casos-visibles li { display: flex; flex-wrap: wrap; gap: var(--espacio-4); padding: var(--espacio-2) var(--espacio-3); background: var(--color-marino-50); border-radius: var(--radio-md); }
    code { font-family: ui-monospace, Menlo, Consolas, monospace; }
    .herramientas { display: flex; align-items: center; gap: var(--espacio-3); }
    select { min-height: 40px; padding: 0 var(--espacio-3); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie); }
    .acciones { display: flex; gap: var(--espacio-3); }
    .sin-lenguajes { color: var(--color-texto-suave); }
    @media (max-width: 800px) { .cuerpo { grid-template-columns: 1fr; } }
  `,
})
export class PaginaResolucion {
  private readonly servicio = inject(PresentacionServicio);
  private readonly router = inject(Router);
  private readonly idAsignacion = inject(ActivatedRoute).snapshot.paramMap.get('idAsignacion') ?? '';

  protected readonly detalle = signal<DetalleAsignacion | null>(null);
  protected readonly aviso = signal<string | null>(null);
  protected readonly tiempoAgotado = signal(false);
  protected readonly accion = signal<'ninguna' | 'ejecutando' | 'enviando'>('ninguna');
  protected readonly resultadoEjecucion = signal<ResultadoEjecucionModelo | null>(null);
  protected readonly resultadoEnvio = signal<ResultadoEnvioModelo | null>(null);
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
    return clave === null ? '' : (this.codigos()[clave] ?? plantillaInicial(this.lenguajeActual() ?? 0));
  });
  protected readonly bloqueado = computed(() => this.tiempoAgotado() || this.accion() !== 'ninguna');
  protected readonly puedeActuar = computed(() => this.lenguajeActual() !== null && !this.bloqueado());

  constructor() {
    this.servicio.obtenerDetalle(this.idAsignacion).subscribe({
      next: (d) => this.recibirDetalle(d),
      error: (e: unknown) => this.manejarError(e),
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
        this.sincronizar();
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
        this.sincronizar();
      },
      error: (e: unknown) => this.manejarError(e),
    });
  }

  /** El cronómetro solo anticipa el fin del tiempo: se bloquea la pantalla y se confirma con el servidor. */
  protected alAgotarseElTiempo(): void {
    this.tiempoAgotado.set(true);
    this.aviso.set(MENSAJE_TIEMPO_AGOTADO);
    this.sincronizar();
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

  /** Vuelve a consultar el detalle: es la fuente de verdad del tiempo restante, el puntaje y el estado de las preguntas. */
  private sincronizar(): void {
    this.servicio.obtenerDetalle(this.idAsignacion).subscribe({
      next: (d) => this.recibirDetalle(d),
      error: (e: unknown) => {
        const traducido = traducirError(e);
        if (CODIGOS_QUE_VUELVEN_AL_LISTADO.has(traducido.codigo)) this.volverAlListado(traducido.mensaje);
      },
    });
  }

  private recibirDetalle(detalle: DetalleAsignacion): void {
    this.detalle.set(detalle);
    if (detalle.tiempoRestanteSegundos > 0) {
      this.tiempoAgotado.set(false);
      if (this.aviso() === MENSAJE_TIEMPO_AGOTADO) this.aviso.set(null);
    }
  }

  private manejarError(error: unknown): void {
    const traducido = traducirError(error);
    this.accion.set('ninguna');
    if (CODIGOS_QUE_VUELVEN_AL_LISTADO.has(traducido.codigo)) {
      this.volverAlListado(traducido.mensaje);
      return;
    }
    this.aviso.set(traducido.mensaje);
    if (traducido.codigo === 'TIEMPO_AGOTADO') {
      this.tiempoAgotado.set(true);
      this.sincronizar();
    }
  }

  private volverAlListado(mensaje: string): void {
    this.servicio.publicarAviso(mensaje);
    void this.router.navigate(['/presentacion']);
  }
}
