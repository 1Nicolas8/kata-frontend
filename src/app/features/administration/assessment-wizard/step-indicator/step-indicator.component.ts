import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Indicador de progreso del asistente: los pasos ya recorridos permiten volver atrás; el resto no es clicable. */
@Component({
  selector: 'app-step-indicator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav [attr.aria-label]="etiqueta()">
      <ol>
        @for (nombre of pasos(); track $index) {
          <li [attr.aria-current]="$index + 1 === actual() ? 'step' : null" [class.hecho]="$index + 1 < actual()" [class.actual]="$index + 1 === actual()">
            @if ($index + 1 < actual()) {
              <button type="button" (click)="ir.emit($index + 1)">
                <span class="numero">{{ $index + 1 }}</span>
                <span class="texto">{{ nombre }}</span>
              </button>
            } @else {
              <span class="paso">
                <span class="numero">{{ $index + 1 }}</span>
                <span class="texto">{{ nombre }}</span>
              </span>
            }
          </li>
        }
      </ol>
      <p class="nombre-actual" aria-hidden="true">{{ pasos()[actual() - 1] }}</p>
    </nav>
  `,
  styles: `
    ol { display: flex; flex-wrap: wrap; gap: var(--espacio-3); margin: 0; padding: 0; list-style: none; }
    li { flex: 1 1 180px; }
    button, .paso {
      display: flex; align-items: center; gap: var(--espacio-3); width: 100%; min-height: var(--alto-control); padding: 0 var(--espacio-4);
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie);
      color: var(--color-texto-suave); font: inherit; font-weight: 600; text-align: left;
    }
    button { cursor: pointer; color: var(--color-marino-800); border-color: var(--color-marino-800); }
    button:hover { background: var(--color-marino-50); }
    .numero {
      display: inline-grid; place-items: center; width: 1.75rem; height: 1.75rem; border-radius: 50%;
      background: var(--color-borde-suave); color: var(--color-texto-suave); font-size: var(--texto-pequeno);
    }
    .hecho .numero { background: var(--color-marino-800); color: #fff; }
    .actual .paso { border-color: var(--color-marino-800); color: var(--color-marino-800); box-shadow: var(--foco); }
    .actual .numero { background: var(--color-acento); color: var(--color-marino-900); }
    .nombre-actual { display: none; margin: var(--espacio-2) 0 0; font-weight: 600; color: var(--color-marino-800); }
    /* Móvil: solo el círculo numerado de cada paso; el nombre del paso actual va debajo. */
    @media (max-width: 639px) {
      ol { flex-wrap: nowrap; justify-content: center; gap: var(--espacio-3); }
      li { flex: 0 0 auto; }
      button, .paso { width: var(--alto-control); height: var(--alto-control); padding: 0; justify-content: center; border-radius: 50%; }
      .texto { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .nombre-actual { display: block; text-align: center; }
    }
  `,
})
export class StepIndicatorComponent {
  readonly pasos = input.required<string[]>();
  /** Nombre accesible de la navegación. */
  readonly etiqueta = input('Progreso de la creación');
  /** Paso actual, empezando en 1. */
  readonly actual = input.required<number>();
  readonly ir = output<number>();
}
