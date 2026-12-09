import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { AlertMessageComponent } from '../../../../shared/alert-message/alert-message.component';
import { ButtonComponent } from '../../../../shared/button/button.component';
import { nombreLenguaje } from '../../models';
import { BorradorAssessment, BorradorPregunta, Problema, problemasDelBorrador, puntajeTotal } from '../draft';

/** Paso 3 del asistente: resumen, problemas que bloquean y guardado. */
@Component({
  selector: 'app-review-step',
  imports: [AlertMessageComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 tabindex="-1">Revisión y guardado</h2>

    <dl class="resumen">
      <div><dt>Nombre</dt><dd>{{ borrador().nombre }}</dd></div>
      <div><dt>Descripción</dt><dd>{{ borrador().descripcion }}</dd></div>
      <div><dt>Tiempo límite</dt><dd>{{ borrador().tiempoLimiteMin.trim() }} min</dd></div>
      <div><dt>Preguntas</dt><dd>{{ borrador().preguntas.length }}</dd></div>
      <div><dt>Puntaje total</dt><dd>{{ puntaje() }}</dd></div>
    </dl>

    @if (borrador().preguntas.length > 0) {
      <ol class="preguntas">
        @for (pregunta of borrador().preguntas; track pregunta.clave; let i = $index) {
          <li>
            <span class="titulo">Pregunta {{ i + 1 }} · {{ pregunta.titulo.trim() === '' ? 'Sin título' : pregunta.titulo }}</span>
            <span>{{ pregunta.puntaje.trim() }} puntos</span>
            <span>{{ lenguajes(pregunta) }}</span>
            <span>{{ casos(pregunta) }}</span>
          </li>
        }
      </ol>
    }

    <app-alert-message [mensaje]="errorServidor()" />
    @if (faltantesServidor().length > 0) {
      <ul class="faltantes-servidor">
        @for (motivo of faltantesServidor(); track $index) {
          <li>{{ motivo }}</li>
        }
      </ul>
    }

    @if (problemas().length > 0) {
      <section class="bloqueos" aria-labelledby="titulo-problemas">
        <h3 id="titulo-problemas">Problemas que bloquean el guardado</h3>
        <ul class="problemas">
          @for (problema of problemas(); track $index) {
            <li><button type="button" class="problema" (click)="ir.emit(problema)">{{ problema.texto }}</button></li>
          }
        </ul>
      </section>
    } @else {
      <p class="listo" role="status">Todo listo para guardar.</p>
    }

    <div class="guardado">
      <app-button [cargando]="guardando()" [deshabilitado]="problemas().length > 0" (click)="alGuardar()">{{ etiquetaGuardar() }}</app-button>
      @if (problemas().length > 0) {
        <p class="motivo" id="motivo-guardado" aria-live="polite">{{ motivo() }}</p>
      }
    </div>
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-4); }
    h3 { margin-bottom: var(--espacio-2); }
    .resumen { display: grid; gap: var(--espacio-2); margin: 0; padding: 0 0 var(--espacio-4); border-bottom: 1px solid var(--color-borde-suave); }
    .resumen div { display: flex; flex-wrap: wrap; gap: var(--espacio-3); }
    .resumen dt { min-width: 130px; color: var(--color-texto-suave); }
    .resumen dd { margin: 0; font-weight: 600; overflow-wrap: anywhere; }
    .preguntas { display: grid; gap: var(--espacio-2); margin: 0; padding: 0; list-style: none; }
    .preguntas li { display: flex; flex-wrap: wrap; gap: var(--espacio-2) var(--espacio-4); padding: var(--espacio-3) 0; border-bottom: 1px solid var(--color-borde-suave); }
    .preguntas li:last-child { border-bottom: 0; }
    .titulo { font-weight: 600; }
    .bloqueos { padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); background: var(--color-error-fondo); color: var(--color-error); }
    .problemas, .faltantes-servidor { display: grid; gap: var(--espacio-1); margin: 0; padding-left: var(--espacio-5); }
    .faltantes-servidor { color: var(--color-error); }
    .problema { padding: var(--espacio-1) 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; text-decoration: underline; cursor: pointer; }
    .listo { margin: 0; color: var(--color-exito); font-weight: 600; }
    .guardado { display: flex; flex-wrap: wrap; align-items: center; gap: var(--espacio-4); }
    .motivo { margin: 0; color: var(--color-texto-suave); }
  `,
})
export class ReviewStepComponent {
  readonly borrador = input.required<BorradorAssessment>();
  readonly guardando = input(false);
  readonly errorServidor = input<string | null>(null);
  readonly faltantesServidor = input<string[]>([]);
  readonly etiquetaGuardar = input('Guardar assessment');
  /** Con envíos registrados las preguntas no se envían: solo los datos generales pueden bloquear el guardado. */
  readonly soloDatosGenerales = input(false);
  readonly guardar = output<void>();
  readonly ir = output<Problema>();

  protected readonly problemas = computed(() => problemasDelBorrador(this.borrador(), !this.soloDatosGenerales()));
  protected readonly puntaje = computed(() => puntajeTotal(this.borrador()));
  protected readonly motivo = computed(() =>
    this.problemas().length === 1
      ? 'Resuelve el problema indicado para poder guardar.'
      : `Resuelve los ${this.problemas().length} problemas indicados para poder guardar.`,
  );

  protected lenguajes(pregunta: BorradorPregunta): string {
    return pregunta.lenguajes.length === 0 ? 'Sin lenguajes' : pregunta.lenguajes.map(nombreLenguaje).join(', ');
  }

  protected casos(pregunta: BorradorPregunta): string {
    const ocultos = pregunta.casos.filter((c) => c.esOculto).length;
    const visibles = pregunta.casos.length - ocultos;
    return `${visibles} ${visibles === 1 ? 'caso visible' : 'casos visibles'} y ${ocultos} ${ocultos === 1 ? 'oculto' : 'ocultos'}`;
  }

  protected alGuardar(): void {
    if (this.guardando() || this.problemas().length > 0) return;
    this.guardar.emit();
  }
}
