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
import { IconButtonComponent } from '../../../../shared/icon-button/icon-button.component';
import { ConfirmDialogComponent } from '../../../../shared/confirm-dialog/confirm-dialog.component';
import {
  BorradorPregunta,
  MAXIMO_PREGUNTAS,
  agregarPregunta,
  duplicarPregunta,
  eliminarPregunta,
  faltantesDePregunta,
  moverPregunta,
} from '../draft';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { PreguntaEditorComponent } from '../pregunta-editor/pregunta-editor.component';

/** Paso 2 del asistente: lista de preguntas a la izquierda y editor de la seleccionada a la derecha. */
@Component({
  selector: 'app-preguntas-step',
  imports: [IconButtonComponent, ConfirmDialogComponent, PreguntaEditorComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 tabindex="-1">Preguntas</h2>
    <div class="cuerpo">
      <aside class="lateral" aria-label="Lista de preguntas">
        @if (preguntas().length === 0) {
          <p class="vacio">{{ soloLectura() ? 'Aún no hay preguntas.' : 'Aún no hay preguntas. Agrega la primera para empezar.' }}</p>
        }
        <ol class="lista">
          @for (pregunta of preguntas(); track pregunta.clave; let i = $index; let primera = $first; let ultima = $last) {
            <li [class.activa]="pregunta.clave === actual()?.clave">
              <button
                type="button"
                class="seleccionar"
                [attr.aria-current]="pregunta.clave === actual()?.clave ? 'true' : null"
                (click)="seleccionar.emit(pregunta.clave)"
              >
                <span class="nombre" [attr.title]="'Pregunta ' + (i + 1) + ' · ' + tituloDe(pregunta)">Pregunta {{ i + 1 }} · {{ tituloDe(pregunta) }}</span>
                @if (esIncompleta(pregunta)) {
                  <span class="estado incompleta">Incompleta</span>
                } @else {
                  <span class="estado completa">Completa</span>
                }
              </button>
              @if (!soloLectura()) {
              <div class="acciones" role="group" aria-label="Acciones de la pregunta">
                <app-icon-button icono="flechaArriba" [etiqueta]="'Subir pregunta ' + (i + 1)" [deshabilitado]="primera" (pulsar)="mover(pregunta, -1)" />
                <app-icon-button icono="flechaAbajo" [etiqueta]="'Bajar pregunta ' + (i + 1)" [deshabilitado]="ultima" (pulsar)="mover(pregunta, 1)" />
                <app-icon-button icono="duplicar" [etiqueta]="'Duplicar pregunta ' + (i + 1)" [deshabilitado]="llena()" (pulsar)="duplicar(pregunta)" />
                <app-icon-button icono="papelera" [peligro]="true" [etiqueta]="'Eliminar pregunta ' + (i + 1)" (pulsar)="porEliminar.set(pregunta)" />
              </div>
              }
            </li>
          }
        </ol>
        @if (!soloLectura()) {
          <button type="button" id="agregar-pregunta" class="agregar" [disabled]="llena()" (click)="agregar()"><app-icon nombre="mas" />Agregar pregunta</button>
        }
        @if (llena() && !soloLectura()) {
          <p class="vacio">Máximo {{ maximo }} preguntas por assessment.</p>
        }
      </aside>

      <section class="editor" aria-label="Editor de la pregunta seleccionada">
        @if (actual(); as pregunta) {
          <app-pregunta-editor [pregunta]="pregunta" [numero]="numeroActual()" [intentoAvanzar]="intentoAvanzar()" [soloLectura]="soloLectura()" (cambio)="reemplazar($event)" />
        }
      </section>
    </div>

    @if (porEliminar(); as pregunta) {
      <app-confirm-dialog
        [titulo]="'Eliminar pregunta ' + (indiceDe(pregunta) + 1)"
        [mensaje]="mensajeEliminar(pregunta)"
        textoConfirmar="Eliminar pregunta"
        (confirmar)="confirmarEliminar(pregunta)"
        (cancelar)="porEliminar.set(null)"
      />
    }
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    .cuerpo { display: grid; grid-template-columns: 1fr; gap: var(--espacio-4); align-items: start; }
    aside { display: grid; gap: var(--espacio-3); }
    .vacio { margin: 0; color: var(--color-texto-suave); }
    .lista { display: grid; gap: var(--espacio-2); margin: 0; padding: 0; list-style: none; }
    li { display: grid; gap: var(--espacio-1); padding: var(--espacio-2); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); }
    li.activa { border-color: var(--color-marino-800); background: var(--color-marino-50); }
    .seleccionar { display: grid; gap: var(--espacio-1); min-width: 0; min-height: var(--alto-control); padding: var(--espacio-2); border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; border-radius: var(--radio-sm); }
    .nombre { min-width: 0; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .estado { justify-self: start; padding: 1px var(--espacio-2); border-radius: 999px; font-size: var(--texto-minimo); font-weight: 600; }
    .estado.completa { background: var(--color-exito-fondo); color: var(--color-exito); }
    .estado.incompleta { background: var(--color-error-fondo); color: var(--color-error); }
    .acciones { display: flex; flex-wrap: nowrap; justify-content: flex-end; gap: var(--espacio-1); }
    .agregar:disabled { opacity: 0.5; cursor: not-allowed; }
    .agregar {
      display: inline-flex; align-items: center; justify-content: center; gap: var(--espacio-2);
      min-height: var(--alto-control); padding: 0 var(--espacio-5); border: 1.5px solid var(--color-marino-800); border-radius: var(--radio-md);
      background: var(--color-marino-800); color: #fff; font-weight: 600; cursor: pointer;
    }
    .editor { min-width: 0; }
    .editor:empty { display: none; }
    @media (max-width: 639px) { .agregar { width: 100%; } }
    @media (min-width: 1024px) {
      .cuerpo { grid-template-columns: 320px minmax(0, 1fr); gap: var(--espacio-5); }
      .lateral { position: sticky; top: var(--espacio-4); max-height: calc(100vh - 2 * var(--espacio-4)); overflow-y: auto; }
    }
  `,
})
export class PreguntasStepComponent {
  readonly preguntas = input.required<BorradorPregunta[]>();
  /** Clave de la pregunta seleccionada; si no existe se muestra la primera. */
  readonly seleccionada = input<string | null>(null);
  /** Se activa cuando el usuario ya intentó avanzar del paso: el editor muestra de inmediato lo que falta. */
  readonly intentoAvanzar = input(false);
  /** Con envíos registrados las preguntas solo se ven: sin agregar, duplicar, mover ni eliminar, y el editor deshabilitado. */
  readonly soloLectura = input(false);
  readonly cambio = output<BorradorPregunta[]>();
  readonly seleccionar = output<string>();

  protected readonly maximo = MAXIMO_PREGUNTAS;
  protected readonly porEliminar = signal<BorradorPregunta | null>(null);
  protected readonly llena = computed(() => this.preguntas().length >= MAXIMO_PREGUNTAS);
  protected readonly actual = computed(() => {
    const lista = this.preguntas();
    return lista.find((p) => p.clave === this.seleccionada()) ?? lista[0] ?? null;
  });
  protected readonly numeroActual = computed(() => this.indiceDe(this.actual()!) + 1);

  private readonly editor = viewChild(PreguntaEditorComponent);
  private readonly raiz = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  /** Lleva el foco a `agregar-pregunta` o a un campo del editor de la pregunta seleccionada. */
  enfocar(campo: string): void {
    if (campo === 'agregar-pregunta') {
      afterNextRender(() => this.raiz.querySelector<HTMLElement>('#agregar-pregunta')?.focus(), { injector: this.injector });
    } else {
      this.editor()?.enfocar(campo);
    }
  }

  protected indiceDe(pregunta: BorradorPregunta): number {
    return this.preguntas().findIndex((p) => p.clave === pregunta.clave);
  }

  protected tituloDe(pregunta: BorradorPregunta): string {
    return pregunta.titulo.trim() === '' ? 'Sin título' : pregunta.titulo;
  }

  protected esIncompleta(pregunta: BorradorPregunta): boolean {
    return faltantesDePregunta(pregunta).length > 0;
  }

  protected agregar(): void {
    const lista = agregarPregunta(this.preguntas());
    this.cambio.emit(lista);
    this.seleccionar.emit(lista[lista.length - 1].clave);
    this.enfocar('pregunta-titulo');
  }

  protected duplicar(pregunta: BorradorPregunta): void {
    const lista = duplicarPregunta(this.preguntas(), pregunta.clave);
    this.cambio.emit(lista);
    this.seleccionar.emit(lista[this.indiceDe(pregunta) + 1].clave);
  }

  protected mover(pregunta: BorradorPregunta, desplazamiento: -1 | 1): void {
    this.cambio.emit(moverPregunta(this.preguntas(), pregunta.clave, desplazamiento));
  }

  protected reemplazar(editada: BorradorPregunta): void {
    this.cambio.emit(this.preguntas().map((p) => (p.clave === editada.clave ? editada : p)));
  }

  protected mensajeEliminar(pregunta: BorradorPregunta): string {
    const titulo = pregunta.titulo.trim() === '' ? 'sin título' : `«${pregunta.titulo.trim()}»`;
    return `¿Eliminar la pregunta ${this.indiceDe(pregunta) + 1} (${titulo})? Esta acción no se puede deshacer.`;
  }

  protected confirmarEliminar(pregunta: BorradorPregunta): void {
    const indice = this.indiceDe(pregunta);
    const restantes = eliminarPregunta(this.preguntas(), pregunta.clave);
    const estabaSeleccionada = pregunta.clave === this.actual()?.clave;
    this.porEliminar.set(null);
    this.cambio.emit(restantes);
    if (estabaSeleccionada && restantes.length > 0) {
      this.seleccionar.emit(restantes[Math.min(indice, restantes.length - 1)].clave);
    }
    afterNextRender(
      () => {
        const destino =
          this.raiz.querySelector<HTMLElement>('button.seleccionar[aria-current="true"]') ??
          this.raiz.querySelector<HTMLElement>('#agregar-pregunta');
        destino?.focus();
      },
      { injector: this.injector },
    );
  }
}
