import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { Icono } from '../icono/icono';
import { iniciales } from '../utilidades/texto';

@Component({
  selector: 'app-menu-usuario',
  imports: [Icono],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="menu-usuario" (keydown.escape)="abierto.set(false)">
      <button type="button" class="disparador" aria-haspopup="menu" [attr.aria-expanded]="abierto()" (click)="abierto.set(!abierto())">
        <span class="avatar">{{ iniciales(nombre()) }}</span>
        <span class="nombre">{{ nombre() }}</span>
        <app-icono nombre="chevron" />
      </button>
      @if (abierto()) {
        <div class="opciones" role="menu">
          <button type="button" role="menuitem" (click)="cerrar()">Cerrar sesión</button>
        </div>
      }
    </div>
  `,
  styles: `
    .menu-usuario { position: relative; }
    .disparador {
      display: flex; align-items: center; gap: var(--espacio-3); width: 100%; padding: var(--espacio-2);
      background: transparent; border: 0; border-radius: var(--radio-md); color: inherit; cursor: pointer; text-align: left;
    }
    .disparador:hover { background: rgba(255, 255, 255, 0.08); }
    .avatar {
      display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%;
      background: var(--color-superficie); color: var(--color-marino-800); font-size: 0.8rem; font-weight: 700;
    }
    .nombre { flex: 1; font-size: 0.9rem; }
    .opciones {
      position: absolute; bottom: calc(100% + var(--espacio-2)); left: 0; right: 0; padding: var(--espacio-1);
      background: var(--color-superficie); border-radius: var(--radio-md); box-shadow: var(--sombra-menu);
    }
    .opciones button {
      width: 100%; padding: var(--espacio-3); background: transparent; border: 0; border-radius: var(--radio-sm);
      color: var(--color-texto); text-align: left; cursor: pointer;
    }
    .opciones button:hover { background: var(--color-marino-50); }
  `,
})
export class MenuUsuario {
  readonly nombre = input.required<string>();
  readonly cerrarSesion = output<void>();
  protected readonly abierto = signal(false);
  protected readonly iniciales = iniciales;

  protected cerrar(): void {
    this.abierto.set(false);
    this.cerrarSesion.emit();
  }
}
