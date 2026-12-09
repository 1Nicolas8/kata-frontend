import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';

function dosDigitos(valor: number): string {
  return String(valor).padStart(2, '0');
}

export function formatearTiempo(segundos: number): string {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const resto = segundos % 60;
  return horas > 0 ? `${horas}:${dosDigitos(minutos)}:${dosDigitos(resto)}` : `${dosDigitos(minutos)}:${dosDigitos(resto)}`;
}

/**
 * Cuenta regresiva presentacional. El servidor es la fuente de verdad: cada valor nuevo de
 * `tiempoRestanteSegundos` reemplaza la cuenta local, que solo anticipa el paso del tiempo en pantalla.
 */
@Component({
  selector: 'app-cronometro',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="cronometro" [class.agotado]="restante() === 0">
      <span class="titulo">Tiempo restante</span>
      <span class="valor" role="timer" aria-label="Tiempo restante">{{ texto() }}</span>
    </p>
  `,
  styles: `
    .cronometro { display: inline-flex; align-items: baseline; gap: var(--espacio-2); }
    .titulo { font-size: var(--texto-minimo); color: var(--color-texto-suave); }
    .valor { font-size: 1.25rem; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--color-marino-800); }
    .agotado .valor { color: var(--color-error); }
  `,
})
export class Cronometro {
  readonly tiempoRestanteSegundos = input.required<number>();
  readonly tiempoAgotado = output<void>();

  protected readonly restante = linkedSignal(() => Math.max(0, this.tiempoRestanteSegundos()));
  protected readonly texto = computed(() => formatearTiempo(this.restante()));
  private avisado = false;

  constructor() {
    const intervalo = setInterval(() => this.restante.update((valor) => Math.max(0, valor - 1)), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(intervalo));
    effect(() => {
      if (this.restante() > 0) {
        this.avisado = false;
      } else if (!this.avisado) {
        this.avisado = true;
        this.tiempoAgotado.emit();
      }
    });
  }
}
