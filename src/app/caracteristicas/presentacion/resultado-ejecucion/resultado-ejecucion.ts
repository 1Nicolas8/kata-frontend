import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CasosEjecutados } from '../casos-ejecutados/casos-ejecutados';
import { EstadoCalificacion, ResultadoEjecucion as Resultado } from '../modelos';

const TEXTO_POR_ESTADO: Partial<Record<EstadoCalificacion, string>> = {
  'Tiempo excedido': 'Se excedió el tiempo permitido de ejecución.',
  'Memoria excedida': 'Se excedió el límite de recursos permitido.',
};

@Component({
  selector: 'app-resultado-ejecucion',
  imports: [CasosEjecutados],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (resultado().compilacionExitosa) {
      <p class="compilacion">Compilación exitosa</p>
    }
    @if (resultado().estado !== 'Calificado') {
      <div class="problema" role="alert">
        <h3>{{ resultado().estado }}</h3>
        <pre>{{ detalle() }}</pre>
      </div>
    }
    <app-casos-ejecutados [casos]="resultado().casos" />
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-3); }
    .compilacion { font-weight: 700; color: var(--color-exito); }
    .problema { padding: var(--espacio-3) var(--espacio-4); background: var(--color-error-fondo); color: var(--color-error); border-radius: var(--radio-md); }
    h3 { font-size: 1rem; }
    pre { margin: var(--espacio-1) 0 0; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; }
  `,
})
export class ResultadoEjecucion {
  readonly resultado = input.required<Resultado>();
  protected readonly detalle = computed(() => this.resultado().mensajeError ?? TEXTO_POR_ESTADO[this.resultado().estado] ?? '');
}
