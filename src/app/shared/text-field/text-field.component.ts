import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-text-field',
  imports: [ReactiveFormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="identificador()">{{ etiqueta() }}</label>
    <div class="caja" [class.invalido]="error()">
      @if (icono(); as nombre) {
        <app-icon [nombre]="nombre" />
      }
      <input
        [id]="identificador()"
        [formControl]="control()"
        [type]="tipoActual()"
        [placeholder]="placeholder()"
        [attr.autocomplete]="autocompletar()"
        [attr.inputmode]="modoEntrada()"
        [attr.aria-invalid]="error() ? 'true' : 'false'"
        [attr.aria-describedby]="identificador() + '-error'"
      />
      @if (tipo() === 'password') {
        <button
          type="button"
          class="alternar"
          [attr.aria-label]="visible() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
          [attr.aria-pressed]="visible()"
          (click)="visible.set(!visible())"
        >
          <app-icon [nombre]="visible() ? 'ojoTachado' : 'ojo'" />
        </button>
      }
    </div>
    <p class="error" [id]="identificador() + '-error'" aria-live="polite">{{ error() }}</p>
  `,
  styles: `
    :host { display: block; }
    label { display: block; font-weight: 600; margin-bottom: var(--espacio-2); }
    .caja {
      display: flex; align-items: center; gap: var(--espacio-3); min-height: var(--alto-control); padding: 0 var(--espacio-4);
      background: var(--color-superficie); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md);
      color: var(--color-texto);
    }
    .caja:focus-within { border-color: var(--color-marino-700); box-shadow: var(--foco); }
    .caja.invalido { border-color: var(--color-error); }
    .caja:has(input:disabled) { background: var(--color-fondo); color: var(--color-texto-suave); cursor: not-allowed; }
    input:disabled { cursor: not-allowed; }
    input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit; }
    /* El resaltado de foco lo dibuja la caja (:focus-within); el input interno no repite el contorno global. */
    input:focus-visible { outline: 0; box-shadow: none; }
    input::placeholder { color: var(--color-texto-tenue); }
    .alternar { border: 0; background: transparent; color: inherit; cursor: pointer; padding: var(--espacio-1); border-radius: var(--radio-sm); }
    .error { margin-top: var(--espacio-1); color: var(--color-error); font-size: var(--texto-minimo); }
    .error:empty { display: none; }
  `,
})
export class TextFieldComponent {
  readonly etiqueta = input.required<string>();
  readonly identificador = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly tipo = input<'text' | 'email' | 'password'>('text');
  readonly icono = input<IconName | null>(null);
  readonly placeholder = input('');
  readonly autocompletar = input<string | null>(null);
  readonly modoEntrada = input<'numeric' | null>(null);
  readonly error = input<string | null>(null);

  protected readonly visible = signal(false);
  protected tipoActual(): string {
    return this.tipo() === 'password' && this.visible() ? 'text' : this.tipo();
  }
}
