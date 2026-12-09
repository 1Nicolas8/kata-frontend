import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { plantillaInicial } from '../../../presentation/plantillas';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { LENGUAJES, nombreLenguaje } from '../../models';
import { BorradorCaso, BorradorPregunta, faltantesDePregunta } from '../draft';
import { CasosTableComponent } from '../casos-table/casos-table.component';

function estaTocada(p: BorradorPregunta): boolean {
  return p.titulo !== '' || p.descripcion !== '' || p.puntaje !== '' || p.lenguajes.length > 0 || p.casos.length > 0;
}

/** Editor de la pregunta seleccionada: presentacional, emite la pregunta completa en cada cambio. */
@Component({
  selector: 'app-pregunta-editor',
  imports: [IconComponent, CasosTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Pregunta {{ numero() }}</h3>

    <section class="seccion" aria-labelledby="titulo-datos">
      <h4 id="titulo-datos">Datos</h4>
      <div class="campo">
        <label for="pregunta-titulo">Título</label>
        <input
          id="pregunta-titulo"
          type="text"
          autocomplete="off"
          [value]="pregunta().titulo"
          [disabled]="soloLectura()"
          [attr.aria-invalid]="errorDe('pregunta-titulo') ? 'true' : 'false'"
          aria-describedby="pregunta-titulo-error"
          (input)="editar('titulo', $event)"
        />
        <p class="error" id="pregunta-titulo-error" aria-live="polite">{{ errorDe('pregunta-titulo') }}</p>
      </div>

      <div class="campo">
        <label for="pregunta-descripcion">Enunciado</label>
        <textarea id="pregunta-descripcion" rows="5" [value]="pregunta().descripcion" [disabled]="soloLectura()" (input)="editar('descripcion', $event)"></textarea>
      </div>

      <div class="campo corto">
        <label for="pregunta-puntaje">Puntaje</label>
        <input
          id="pregunta-puntaje"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          [value]="pregunta().puntaje"
          [disabled]="soloLectura()"
          [attr.aria-invalid]="errorDe('pregunta-puntaje') ? 'true' : 'false'"
          aria-describedby="pregunta-puntaje-error"
          (input)="editar('puntaje', $event)"
        />
        <p class="error" id="pregunta-puntaje-error" aria-live="polite">{{ errorDe('pregunta-puntaje') }}</p>
      </div>
    </section>

    <section class="seccion plantillas" aria-labelledby="titulo-plantillas">
      <h4 id="titulo-plantillas">Lenguajes y plantillas</h4>
      <fieldset id="pregunta-lenguajes" tabindex="-1">
        <legend>Lenguajes permitidos</legend>
        <div class="chips">
          @for (lenguaje of lenguajes; track lenguaje.id) {
            <button
              type="button"
              class="chip"
              [id]="'lenguaje-' + lenguaje.id"
              [disabled]="soloLectura()"
              [attr.aria-pressed]="estaActivo(lenguaje.id)"
              (click)="alternarLenguaje(lenguaje.id)"
            >
              @if (estaActivo(lenguaje.id)) {
                <app-icon nombre="check" />
              }
              {{ lenguaje.nombre }}
            </button>
          }
        </div>
      </fieldset>
      <p class="ayuda">
        Es el código inicial que verá el candidato en cada lenguaje. La plantilla es opcional: si la dejas vacía, el candidato
        verá una plantilla genérica.
      </p>
      @if (pestanaActiva(); as idActivo) {
        <div role="tablist" aria-label="Plantilla de código por lenguaje">
          @for (id of pregunta().lenguajes; track id) {
            <button
              type="button"
              role="tab"
              [id]="'pestana-' + id"
              [attr.aria-selected]="id === idActivo"
              [attr.aria-controls]="'panel-' + id"
              [tabindex]="id === idActivo ? 0 : -1"
              (click)="idPestana.set(id)"
              (keydown)="alTeclearPestana($event, id)"
            >
              {{ nombre(id) }}
            </button>
          }
        </div>
        <div role="tabpanel" [id]="'panel-' + idActivo" [attr.aria-labelledby]="'pestana-' + idActivo">
          <label [for]="'plantilla-' + idActivo">Plantilla de {{ nombre(idActivo) }}</label>
          <textarea
            class="codigo"
            rows="12"
            spellcheck="false"
            [id]="'plantilla-' + idActivo"
            [value]="pregunta().plantillas[idActivo] ?? ''"
            [disabled]="soloLectura()"
            [attr.aria-invalid]="errorDe('plantilla-' + idActivo) ? 'true' : 'false'"
            [attr.aria-describedby]="'plantilla-' + idActivo + '-error'"
            (input)="editarPlantilla(idActivo, $event)"
          ></textarea>
          <p class="error" [id]="'plantilla-' + idActivo + '-error'" aria-live="polite">{{ errorDe('plantilla-' + idActivo) }}</p>
          @if (!soloLectura()) {
            <button type="button" class="restablecer" (click)="restablecer(idActivo)">Restablecer plantilla</button>
          }
        </div>
      } @else {
        <p class="ayuda">Activa un lenguaje para definir su plantilla de código.</p>
      }
    </section>

    <section class="seccion casos" aria-labelledby="titulo-casos">
      <h4 id="titulo-casos">Casos de prueba</h4>
      <p class="ayuda">Cada pregunta necesita al menos un caso visible y uno oculto. Los casos ocultos no se muestran al candidato.</p>
      <app-casos-table [casos]="pregunta().casos" [soloLectura]="soloLectura()" (cambio)="cambiarCasos($event)" />
    </section>

    @if (mostrarResumen()) {
      <p class="resumen" [class.completa]="faltantes().length === 0" aria-live="polite">{{ textoResumen() }}</p>
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); min-width: 0; }
    .seccion { display: grid; gap: var(--espacio-3); padding-top: var(--espacio-4); border-top: 1px solid var(--color-borde-suave); }
    .seccion:first-of-type { padding-top: 0; border-top: 0; }
    h4 { color: var(--color-texto-suave); font-size: var(--texto-pequeno); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
    label { display: block; font-weight: 600; margin-bottom: var(--espacio-2); }
    .campo input, .campo textarea, .plantillas textarea {
      display: block; width: 100%; padding: var(--espacio-3) var(--espacio-4); font: inherit; background: var(--color-superficie);
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); color: var(--color-texto);
    }
    .campo textarea, .plantillas textarea { resize: vertical; }
    .campo input:disabled, .campo textarea:disabled, .plantillas textarea:disabled {
      background: var(--color-fondo); color: var(--color-texto-suave); cursor: not-allowed; resize: none;
    }
    .campo input { min-height: var(--alto-control); padding-top: 0; padding-bottom: 0; }
    .campo input:focus, .campo textarea:focus, .plantillas textarea:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .campo input[aria-invalid='true'], .plantillas textarea[aria-invalid='true'] { border-color: var(--color-error); }
    .campo + .campo { margin-top: var(--espacio-3); }
    .corto { max-width: 220px; }
    .error { margin: var(--espacio-1) 0 0; color: var(--color-error); font-size: var(--texto-minimo); }
    .error:empty { display: none; }
    fieldset { margin: 0; padding: 0; border: 0; }
    fieldset:focus { outline: 0; box-shadow: var(--foco); border-radius: var(--radio-md); }
    legend { padding: 0; font-weight: 600; margin-bottom: var(--espacio-2); }
    .chips { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
    .chip {
      display: inline-flex; align-items: center; gap: var(--espacio-2); min-height: var(--alto-control-compacto); padding: 0 var(--espacio-4);
      border: 1.5px solid var(--color-borde); border-radius: 999px; background: var(--color-superficie); color: var(--color-texto);
      font-weight: 600; cursor: pointer;
    }
    .chip[aria-pressed='true'] { border-color: var(--color-marino-800); background: var(--color-marino-800); color: #fff; }
    .chip:disabled { opacity: 0.6; cursor: not-allowed; }
    .chip:focus-visible { box-shadow: var(--foco); }
    .ayuda { margin: 0; color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    [role='tablist'] { display: flex; flex-wrap: wrap; gap: var(--espacio-2); }
    [role='tab'] {
      min-height: var(--alto-control-compacto); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-texto-suave); font-weight: 600; cursor: pointer;
    }
    [role='tab'][aria-selected='true'] { border-color: var(--color-marino-800); color: var(--color-marino-800); background: var(--color-marino-50); }
    [role='tabpanel'] { display: grid; gap: var(--espacio-2); }
    [role='tabpanel'] label { margin-bottom: 0; }
    .codigo { min-height: calc(12 * 1.5em); font-family: ui-monospace, Menlo, Consolas, monospace; font-size: var(--texto-pequeno); line-height: 1.5; tab-size: 4; }
    .restablecer {
      justify-self: start; min-height: var(--alto-control-compacto); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .restablecer:hover { background: var(--color-marino-50); }
    .resumen { margin: 0; padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); background: var(--color-error-fondo); color: var(--color-error); font-size: var(--texto-pequeno); }
    .resumen.completa { background: var(--color-exito-fondo); color: var(--color-exito); }
  `,
})
export class PreguntaEditorComponent {
  readonly pregunta = input.required<BorradorPregunta>();
  readonly numero = input.required<number>();
  /** Se activa cuando el usuario ya intentó avanzar del paso: el recuadro de lo que falta se muestra aunque no se haya editado nada. */
  readonly intentoAvanzar = input(false);
  /** Con envíos registrados la pregunta no se puede modificar: todo queda deshabilitado. */
  readonly soloLectura = input(false);
  readonly cambio = output<BorradorPregunta>();

  protected readonly lenguajes = LENGUAJES;
  protected readonly idPestana = signal<number | null>(null);
  protected readonly pestanaActiva = computed(() => {
    const activos = this.pregunta().lenguajes;
    const elegido = this.idPestana();
    return elegido !== null && activos.includes(elegido) ? elegido : (activos[0] ?? null);
  });
  protected readonly faltantes = computed(() => faltantesDePregunta(this.pregunta()));
  protected readonly textoResumen = computed(() => {
    const faltantes = this.faltantes();
    return faltantes.length === 0 ? 'La pregunta está completa.' : `Falta: ${faltantes.map((f) => f.etiqueta).join(', ')}.`;
  });

  /** El recuadro de lo que falta solo aparece si ya se intentó avanzar o la pregunta ya fue tocada (algún campo editado). */
  protected readonly mostrarResumen = computed(() => this.intentoAvanzar() || estaTocada(this.pregunta()));

  private readonly tabla = viewChild(CasosTableComponent);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Lleva el foco al campo indicado (`pregunta-titulo`, `plantilla-<id>`, `tabla-casos`...), abriendo antes la pestaña que haga falta. */
  enfocar(campo: string): void {
    if (campo.startsWith('plantilla-')) this.idPestana.set(Number(campo.slice('plantilla-'.length)));
    afterNextRender(
      () => {
        if (campo === 'tabla-casos') this.tabla()?.enfocar();
        else this.raiz.querySelector<HTMLElement>(`#${campo}`)?.focus();
      },
      { injector: this.injector },
    );
  }

  protected nombre(id: number): string {
    return nombreLenguaje(id);
  }

  protected estaActivo(id: number): boolean {
    return this.pregunta().lenguajes.includes(id);
  }

  /** Solo se informa un valor ya escrito y erróneo; lo que falta lo resume el recuadro inferior. */
  protected errorDe(campo: string): string | null {
    const faltante = this.faltantes().find((f) => f.campo === campo);
    if (faltante === undefined) return null;
    const vacio =
      (campo === 'pregunta-titulo' && this.pregunta().titulo.trim() === '') ||
      (campo === 'pregunta-puntaje' && this.pregunta().puntaje.trim() === '');
    return vacio ? null : faltante.mensaje;
  }

  protected editar(campo: 'titulo' | 'descripcion' | 'puntaje', evento: Event): void {
    this.cambio.emit({ ...this.pregunta(), [campo]: (evento.target as HTMLInputElement | HTMLTextAreaElement).value });
  }

  protected alternarLenguaje(id: number): void {
    const activos = this.pregunta().lenguajes;
    const nuevos = activos.includes(id) ? activos.filter((x) => x !== id) : [...activos, id];
    const ordenados = LENGUAJES.map((l) => l.id).filter((x) => nuevos.includes(x));
    const plantillas = { ...this.pregunta().plantillas };
    if (!activos.includes(id) && (plantillas[id] ?? '') === '') plantillas[id] = plantillaInicial(id);
    this.cambio.emit({ ...this.pregunta(), lenguajes: ordenados, plantillas });
  }

  protected editarPlantilla(id: number, evento: Event): void {
    this.fijarPlantilla(id, (evento.target as HTMLTextAreaElement).value);
  }

  protected restablecer(id: number): void {
    this.fijarPlantilla(id, plantillaInicial(id));
  }

  protected cambiarCasos(casos: BorradorCaso[]): void {
    this.cambio.emit({ ...this.pregunta(), casos });
  }

  /** Flechas izquierda y derecha recorren las pestañas, como en un grupo de pestañas estándar. */
  protected alTeclearPestana(evento: KeyboardEvent, id: number): void {
    const activos = this.pregunta().lenguajes;
    const desplazamiento = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0;
    if (desplazamiento === 0) return;
    evento.preventDefault();
    const siguiente = activos[(activos.indexOf(id) + desplazamiento + activos.length) % activos.length];
    this.idPestana.set(siguiente);
    afterNextRender(() => this.raiz.querySelector<HTMLElement>(`#pestana-${siguiente}`)?.focus(), { injector: this.injector });
  }

  private fijarPlantilla(id: number, texto: string): void {
    this.cambio.emit({ ...this.pregunta(), plantillas: { ...this.pregunta().plantillas, [id]: texto } });
  }
}
