import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PreguntaPresentada } from '../models';

@Component({
  selector: 'app-resolution-preguntas-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav aria-label="Preguntas">
      <ul>
        @for (pregunta of preguntas(); track pregunta.id) {
          <li>
            <button type="button" [attr.aria-current]="pregunta.id === seleccionadaId() ? 'true' : null" (click)="seleccionar.emit(pregunta.id)">
              <span class="titulo">{{ pregunta.orden }}. {{ pregunta.titulo }}</span>
              <span class="estado" [class.respondida]="pregunta.estado === 'Respondida'">{{ pregunta.estado }}</span>
              <span class="puntaje">{{ pregunta.puntajeObtenido }} / {{ pregunta.puntaje }}</span>
            </button>
          </li>
        }
      </ul>
    </nav>
  `,
  styles: `
    ul { display: grid; gap: var(--espacio-2); list-style: none; padding: 0; margin: 0; }
    button {
      display: grid; gap: 2px; width: 100%; padding: var(--espacio-3); text-align: left; cursor: pointer;
      background: var(--color-superficie); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); color: var(--color-texto);
    }
    button[aria-current='true'] { border-color: var(--color-marino-800); background: var(--color-marino-50); }
    .titulo { font-weight: 600; }
    .estado, .puntaje { font-size: var(--texto-minimo); color: var(--color-texto-suave); }
    .estado.respondida { color: var(--color-exito); }
    /* Bajo 1024px la lista va arriba como tarjetas horizontales compactas. */
    @media (max-width: 1023px) {
      ul { display: flex; gap: var(--espacio-2); overflow-x: auto; padding-bottom: var(--espacio-2); }
      li { flex: 0 0 180px; }
    }
  `,
})
export class ResolutionPreguntasListComponent {
  readonly preguntas = input.required<PreguntaPresentada[]>();
  readonly seleccionadaId = input<string | null>(null);
  readonly seleccionar = output<string>();
}
