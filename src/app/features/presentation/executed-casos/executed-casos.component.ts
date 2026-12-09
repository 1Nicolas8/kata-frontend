import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CasoEjecutado } from '../models';

@Component({
  selector: 'app-executed-casos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (caso of casos(); track $index) {
        <li [class.fallido]="!caso.exitoso">
          <p class="veredicto" [class.ok]="caso.exitoso">{{ caso.exitoso ? 'Aprobado' : 'Fallido' }}</p>
          <dl>
            <dt>Entrada</dt>
            <dd><pre>{{ caso.entrada }}</pre></dd>
            <dt>Salida esperada</dt>
            <dd><pre>{{ caso.salidaEsperada }}</pre></dd>
            <dt>Salida obtenida</dt>
            <dd><pre>{{ caso.salidaObtenida }}</pre></dd>
          </dl>
          @if (caso.error) {
            <pre class="error-caso">{{ caso.error }}</pre>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul { display: grid; gap: var(--espacio-3); list-style: none; padding: 0; margin: 0; }
    li { padding: var(--espacio-3) var(--espacio-4); border: 1px solid var(--color-borde); border-radius: var(--radio-md); background: var(--color-superficie); }
    li.fallido { border-color: var(--color-error); }
    .veredicto { font-weight: 700; color: var(--color-error); }
    .veredicto.ok { color: var(--color-exito); }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: var(--espacio-1) var(--espacio-4); margin: var(--espacio-2) 0 0; }
    dt { color: var(--color-texto-suave); font-size: var(--texto-minimo); }
    dd { margin: 0; }
    pre { margin: 0; font-family: ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; }
    .error-caso { margin-top: var(--espacio-2); padding: var(--espacio-2); background: var(--color-error-fondo); color: var(--color-error); border-radius: var(--radio-sm); }
  `,
})
export class ExecutedCasosComponent {
  readonly casos = input.required<CasoEjecutado[]>();
}
