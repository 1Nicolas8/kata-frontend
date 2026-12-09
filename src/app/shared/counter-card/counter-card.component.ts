import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-counter-card',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="icono"><app-icon [nombre]="icono()" /></div>
    <div>
      @switch (estado()) {
        @case ('cargando') {
          <p class="valor tenue" role="status">Cargando…</p>
        }
        @case ('error') {
          <p class="valor tenue">No disponible</p>
        }
        @default {
          <p class="valor">{{ valor() }}</p>
        }
      }
      <p class="etiqueta">{{ etiqueta() }}</p>
    </div>
  `,
  styles: `
    :host {
      display: flex; align-items: center; gap: var(--espacio-4); padding: var(--espacio-4) var(--espacio-5);
      background: var(--color-superficie); border: 1px solid var(--color-borde-suave);
      border-radius: var(--radio-lg); box-shadow: var(--sombra-tarjeta); min-width: min(240px, 100%);
    }
    .icono {
      display: grid; place-items: center; width: 56px; height: 56px; border-radius: var(--radio-md);
      background: var(--color-marino-100); color: var(--color-marino-800);
    }
    .valor { font-size: 1.75rem; font-weight: 700; line-height: 1.2; }
    .valor.tenue { font-size: var(--texto-base); color: var(--color-texto-tenue); }
    .etiqueta { color: var(--color-texto-suave); }
  `,
})
export class CounterCardComponent {
  readonly etiqueta = input.required<string>();
  readonly icono = input.required<IconName>();
  readonly valor = input<number | null>(null);
  readonly estado = input<'cargando' | 'listo' | 'error'>('listo');
}
