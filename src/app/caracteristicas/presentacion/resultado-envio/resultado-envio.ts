import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { CasosEjecutados } from '../casos-ejecutados/casos-ejecutados';
import { EstadoCalificacion, ResultadoEnvio as Resultado } from '../modelos';

const TEXTO_POR_ESTADO: Partial<Record<EstadoCalificacion, string>> = {
  'Tiempo excedido': 'Se excedió el tiempo permitido de ejecución.',
  'Memoria excedida': 'Se excedió el límite de recursos permitido.',
};

@Component({
  selector: 'app-resultado-envio',
  imports: [CasosEjecutados],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3 class="estado-envio">{{ resultado().estado }}</h3>
    @if (resultado().estado !== 'Calificado') {
      <div class="problema" role="alert">
        <h3>{{ resultado().estado }}</h3>
        <pre>{{ detalle() }}</pre>
      </div>
    }
    <p>Porcentaje de casos exitosos: {{ resultado().porcentajeCasosExitosos }} %</p>
    <p>Puntaje obtenido: {{ resultado().puntaje }}</p>
    <ul class="conteos">
      <li>Casos ejecutados: {{ resultado().casosEjecutados }}</li>
      <li>Casos exitosos: {{ resultado().casosExitosos }}</li>
      <li>Casos fallidos: {{ resultado().casosFallidos }}</li>
      @if (resultado().casosOcultos.total > 0) {
        <li>Casos ocultos exitosos: {{ resultado().casosOcultos.exitosos }} de {{ resultado().casosOcultos.total }}</li>
      }
    </ul>
    <app-casos-ejecutados [casos]="resultado().casosVisibles" />
  `,
  styles: `
    :host { display: grid; gap: var(--espacio-3); }
    h3 { font-size: 1rem; }
    .conteos { display: flex; flex-wrap: wrap; gap: var(--espacio-4); list-style: none; padding: 0; margin: 0; color: var(--color-texto-suave); }
    .problema { padding: var(--espacio-3) var(--espacio-4); background: var(--color-error-fondo); color: var(--color-error); border-radius: var(--radio-md); }
    pre { margin: var(--espacio-1) 0 0; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; }
  `,
})
export class ResultadoEnvio {
  readonly resultado = input.required<Resultado>();
  protected readonly detalle = computed(() => this.resultado().mensajeError ?? TEXTO_POR_ESTADO[this.resultado().estado] ?? '');
}
