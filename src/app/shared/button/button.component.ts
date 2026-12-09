import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button [type]="tipo()" [class]="variante()" [disabled]="deshabilitado() || cargando()" [attr.aria-busy]="cargando()">
      <ng-content />
    </button>
  `,
  styles: `
    :host { display: inline-block; }
    button {
      display: inline-flex; align-items: center; justify-content: center; gap: var(--espacio-2);
      width: 100%; min-height: var(--alto-control); padding: 0 var(--espacio-5); border-radius: var(--radio-md);
      font-weight: 600; cursor: pointer; border: 1.5px solid var(--color-marino-800);
    }
    .primario { background: var(--color-marino-800); color: #fff; }
    .primario:hover:not(:disabled) { background: var(--color-marino-700); }
    .secundario { background: var(--color-superficie); color: var(--color-marino-800); }
    .secundario:hover:not(:disabled) { background: var(--color-marino-50); }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
  `,
})
export class ButtonComponent {
  readonly variante = input<'primario' | 'secundario'>('primario');
  readonly tipo = input<'button' | 'submit'>('button');
  readonly cargando = input(false);
  readonly deshabilitado = input(false);
}
