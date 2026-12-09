import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-text-area',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label [for]="identificador()">{{ etiqueta() }}</label>
    <textarea
      [id]="identificador()"
      [formControl]="control()"
      [rows]="filas()"
      [class.invalido]="error()"
      [attr.aria-invalid]="error() ? 'true' : 'false'"
      [attr.aria-describedby]="identificador() + '-error'"
    ></textarea>
    <p class="error" [id]="identificador() + '-error'" aria-live="polite">{{ error() }}</p>
  `,
  styles: `
    :host { display: block; }
    label { display: block; font-weight: 600; margin-bottom: var(--espacio-2); }
    textarea {
      display: block; width: 100%; padding: var(--espacio-3) var(--espacio-4); resize: vertical; font: inherit;
      background: var(--color-superficie); border: 1.5px solid var(--color-borde); border-radius: var(--radio-md);
      color: var(--color-texto);
    }
    textarea:focus { outline: 0; border-color: var(--color-marino-700); box-shadow: var(--foco); }
    textarea.invalido { border-color: var(--color-error); }
    textarea:disabled { background: var(--color-fondo); color: var(--color-texto-suave); cursor: not-allowed; resize: none; }
    .error { margin-top: var(--espacio-1); color: var(--color-error); font-size: var(--texto-minimo); }
    .error:empty { display: none; }
  `,
})
export class TextAreaComponent {
  readonly etiqueta = input.required<string>();
  readonly identificador = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly filas = input(4);
  readonly error = input<string | null>(null);
}
