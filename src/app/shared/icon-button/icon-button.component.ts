import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

/** Botón cuadrado solo con icono para acciones de fila y de tarjeta; la etiqueta es obligatoria. */
@Component({
  selector: 'app-icon-button',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      [class.peligro]="peligro()"
      [attr.aria-label]="etiqueta()"
      [attr.title]="etiqueta()"
      [disabled]="deshabilitado()"
      (click)="pulsar.emit()"
    >
      <app-icon [nombre]="icono()" />
    </button>
  `,
  styles: `
    :host { display: inline-flex; }
    button {
      display: inline-flex; align-items: center; justify-content: center;
      width: var(--alto-control-compacto); height: var(--alto-control-compacto); padding: 0;
      border: 1.5px solid var(--color-borde); border-radius: var(--radio-sm);
      background: var(--color-superficie); color: var(--color-marino-800); cursor: pointer;
    }
    button:hover:not(:disabled) { background: var(--color-marino-50); border-color: var(--color-marino-800); }
    button:focus-visible { outline: 0; box-shadow: var(--foco); }
    button:disabled { opacity: 0.4; cursor: not-allowed; }
    button.peligro:hover:not(:disabled), button.peligro:focus-visible { color: var(--color-error); border-color: var(--color-error); background: var(--color-error-fondo); }
    @media (pointer: coarse) { button { width: var(--alto-control); height: var(--alto-control); } }
  `,
})
export class IconButtonComponent {
  readonly icono = input.required<IconName>();
  readonly etiqueta = input.required<string>();
  readonly peligro = input(false);
  readonly deshabilitado = input(false);
  readonly pulsar = output<void>();
}
