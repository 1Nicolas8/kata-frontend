import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-alert-message',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="region" aria-live="polite">
      @if (mensaje(); as texto) {
        <p [class]="'aviso ' + tipo()">{{ texto }}</p>
      }
    </div>
  `,
  styles: `
    .aviso { padding: var(--espacio-3) var(--espacio-4); border-radius: var(--radio-md); font-size: var(--texto-pequeno); }
    .error { background: var(--color-error-fondo); color: var(--color-error); }
    .info { background: var(--color-marino-50); color: var(--color-marino-800); }
  `,
})
export class AlertMessageComponent {
  readonly mensaje = input<string | null>(null);
  readonly tipo = input<'error' | 'info'>('error');
}
