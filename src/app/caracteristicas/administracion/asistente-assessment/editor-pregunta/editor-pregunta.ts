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
import { plantillaInicial } from '../../../presentacion/plantillas';
import { LENGUAJES, nombreLenguaje } from '../../modelos';
import { BorradorCaso, BorradorPregunta, faltantesDePregunta } from '../borrador';
import { TablaCasos } from '../tabla-casos/tabla-casos';

/** Editor de la pregunta seleccionada: presentacional, emite la pregunta completa en cada cambio. */
@Component({
  selector: 'app-editor-pregunta',
  imports: [TablaCasos],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>Pregunta {{ numero() }}</h3>

    <div class="campo">
      <label for="pregunta-titulo">Título</label>
      <input
        id="pregunta-titulo"
        type="text"
        autocomplete="off"
        [value]="pregunta().titulo"
        [attr.aria-invalid]="errorDe('pregunta-titulo') ? 'true' : 'false'"
        aria-describedby="pregunta-titulo-error"
        (input)="editar('titulo', $event)"
      />
      <p class="error" id="pregunta-titulo-error" aria-live="polite">{{ errorDe('pregunta-titulo') }}</p>
    </div>

    <div class="campo">
      <label for="pregunta-descripcion">Enunciado</label>
      <textarea id="pregunta-descripcion" rows="5" [value]="pregunta().descripcion" (input)="editar('descripcion', $event)"></textarea>
    </div>

    <div class="campo corto">
      <label for="pregunta-puntaje">Puntaje</label>
      <input
        id="pregunta-puntaje"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        [value]="pregunta().puntaje"
        [attr.aria-invalid]="errorDe('pregunta-puntaje') ? 'true' : 'false'"
        aria-describedby="pregunta-puntaje-error"
        (input)="editar('puntaje', $event)"
      />
      <p class="error" id="pregunta-puntaje-error" aria-live="polite">{{ errorDe('pregunta-puntaje') }}</p>
    </div>

    <fieldset id="pregunta-lenguajes" tabindex="-1">
      <legend>Lenguajes permitidos</legend>
      <div class="tarjetas">
        @for (lenguaje of lenguajes; track lenguaje.id) {
          <span class="tarjeta" [class.activa]="estaActivo(lenguaje.id)">
            <input
              type="checkbox"
              [id]="'lenguaje-' + lenguaje.id"
              [checked]="estaActivo(lenguaje.id)"
              (change)="alternarLenguaje(lenguaje.id)"
            />
            <label [for]="'lenguaje-' + lenguaje.id">{{ lenguaje.nombre }}</label>
          </span>
        }
      </div>
    </fieldset>

    <section class="plantillas" aria-labelledby="titulo-plantillas">
      <h4 id="titulo-plantillas">Plantilla de código</h4>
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
            rows="10"
            spellcheck="false"
            [id]="'plantilla-' + idActivo"
            [value]="pregunta().plantillas[idActivo] ?? ''"
            [attr.aria-invalid]="errorDe('plantilla-' + idActivo) ? 'true' : 'false'"
            [attr.aria-describedby]="'plantilla-' + idActivo + '-error'"
            (input)="editarPlantilla(idActivo, $event)"
          ></textarea>
          <p class="error" [id]="'plantilla-' + idActivo + '-error'" aria-live="polite">{{ errorDe('plantilla-' + idActivo) }}</p>
          <button type="button" class="sugerida" (click)="usarSugerida(idActivo)">Usar plantilla sugerida</button>
        </div>
      } @else {
        <p class="ayuda">Activa un lenguaje para definir su plantilla de código.</p>
      }
    </section>

    <section class="casos" aria-labelledby="titulo-casos">
      <h4 id="titulo-casos">Casos de prueba</h4>
      <p class="ayuda">Cada pregunta necesita al menos un caso visible y uno oculto. Los casos ocultos no se muestran al candidato.</p>
      <app-tabla-casos [casos]="pregunta().casos" (cambio)="cambiarCasos($event)" />
    </section>

    <p class="resumen" [class.completa]="faltantes().length === 0" aria-live="polite">{{ textoResumen() }}</p>
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); min-width: 0; }
    h4 { margin-bottom: var(--espacio-1); }
    label { display: block; font-weight: 600; margin-bottom: var(--espacio-2); }
    .campo input, .campo textarea, .plantillas textarea {
      display: block; width: 100%; padding: var(--espacio-3) var(--espacio-4); font: inherit; background: var(--color-superficie);
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); color: var(--color-texto);
    }
    .campo textarea, .plantillas textarea { resize: vertical; }
    .campo input { min-height: var(--alto-control); padding-top: 0; padding-bottom: 0; }
    .campo input:focus, .campo textarea:focus, .plantillas textarea:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .campo input[aria-invalid='true'], .plantillas textarea[aria-invalid='true'] { border-color: var(--color-error); }
    .corto { max-width: 220px; }
    .error { min-height: 1.25rem; margin: var(--espacio-1) 0 0; color: var(--color-error); font-size: var(--texto-minimo); }
    fieldset { margin: 0; padding: 0; border: 0; }
    fieldset:focus { outline: 0; box-shadow: var(--foco); border-radius: var(--radio-md); }
    legend { padding: 0; font-weight: 600; margin-bottom: var(--espacio-2); }
    .tarjetas { display: flex; flex-wrap: wrap; gap: var(--espacio-3); }
    .tarjeta { position: relative; display: inline-flex; }
    .tarjeta input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .tarjeta label {
      display: grid; place-items: center; min-width: 120px; min-height: var(--alto-control); margin: 0; padding: 0 var(--espacio-5);
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie); font-weight: 600;
    }
    .tarjeta.activa label { border-color: var(--color-marino-800); background: var(--color-marino-800); color: #fff; }
    .tarjeta input:focus-visible + label { box-shadow: var(--foco); }
    .ayuda { margin: 0 0 var(--espacio-3); color: var(--color-texto-suave); font-size: var(--texto-pequeno); }
    [role='tablist'] { display: flex; flex-wrap: wrap; gap: var(--espacio-2); margin-bottom: var(--espacio-3); }
    [role='tab'] {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-texto-suave); font-weight: 600; cursor: pointer;
    }
    [role='tab'][aria-selected='true'] { border-color: var(--color-marino-800); color: var(--color-marino-800); background: var(--color-marino-50); }
    .codigo { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: var(--texto-pequeno); tab-size: 4; }
    .sugerida {
      min-height: var(--alto-control); padding: 0 var(--espacio-4); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-superficie); color: var(--color-marino-800); font-weight: 600; cursor: pointer;
    }
    .sugerida:hover { background: var(--color-marino-50); }
    .resumen { margin: 0; padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); background: var(--color-error-fondo); color: var(--color-error); font-size: var(--texto-pequeno); }
    .resumen.completa { background: var(--color-exito-fondo); color: var(--color-exito); }
  `,
})
export class EditorPregunta {
  readonly pregunta = input.required<BorradorPregunta>();
  readonly numero = input.required<number>();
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

  private readonly tabla = viewChild(TablaCasos);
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
    this.cambio.emit({ ...this.pregunta(), lenguajes: ordenados });
  }

  protected editarPlantilla(id: number, evento: Event): void {
    this.fijarPlantilla(id, (evento.target as HTMLTextAreaElement).value);
  }

  protected usarSugerida(id: number): void {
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
