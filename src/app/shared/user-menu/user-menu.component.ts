import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { iniciales } from '../utils/text';

@Component({
  selector: 'app-user-menu',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="menu-usuario" [class.encabezado]="direccion() === 'abajo'" (keydown.escape)="abierto.set(false)">
      <button
        type="button"
        class="disparador"
        aria-haspopup="menu"
        [attr.aria-expanded]="abierto()"
        [attr.aria-label]="compacto() ? 'Menú de usuario: ' + nombre() : null"
        [attr.title]="compacto() ? nombre() : null"
        (click)="abierto.set(!abierto())"
      >
        <span class="avatar">{{ iniciales(nombre()) }}</span>
        @if (!compacto()) {
          <span class="datos-usuario">
            <span class="nombre">{{ nombre() }}</span>
            @if (rol(); as texto) {
              <span class="rol">{{ texto }}</span>
            }
          </span>
          <app-icon nombre="chevron" />
        }
      </button>
      @if (abierto()) {
        <div class="opciones" role="menu" [class.hacia-arriba]="direccion() === 'arriba'" [class.hacia-abajo]="direccion() === 'abajo'">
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
      background: var(--color-superficie); color: var(--color-marino-800); font-size: var(--texto-minimo); font-weight: 700;
    }
    .datos-usuario { display: grid; flex: 1; min-width: 0; }
    .nombre { font-size: var(--texto-pequeno); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rol { font-size: var(--texto-minimo); opacity: 0.75; }
    .avatar { flex: none; }
    .opciones {
      position: absolute; left: 0; right: 0; z-index: 20; min-width: 11rem; padding: var(--espacio-1);
      background: var(--color-superficie); border-radius: var(--radio-md); box-shadow: var(--sombra-menu);
    }
    .opciones.hacia-arriba { bottom: calc(100% + var(--espacio-2)); }
    .opciones.hacia-abajo { top: calc(100% + var(--espacio-2)); left: auto; }
    .opciones button {
      width: 100%; padding: var(--espacio-3); background: transparent; border: 0; border-radius: var(--radio-sm);
      color: var(--color-texto); text-align: left; cursor: pointer;
    }
    .opciones button:hover { background: var(--color-marino-50); }
    /* Móvil (< 640px): en un encabezado el menú se reduce al avatar; el nombre sigue disponible para lectores de pantalla. */
    @media (max-width: 639px) {
      .encabezado .datos-usuario { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .encabezado app-icon { display: none; }
      .encabezado .disparador { width: auto; }
    }
  `,
})
export class UserMenuComponent {
  readonly nombre = input.required<string>();
  /** Hacia dónde se despliega el menú: «arriba» en la barra lateral (al pie) y «abajo» en un encabezado. */
  readonly direccion = input<'arriba' | 'abajo'>('arriba');
  readonly rol = input<string | null>(null);
  /** Reduce la tarjeta a solo el avatar (barra lateral comprimida). */
  readonly compacto = input(false);
  readonly cerrarSesion = output<void>();
  protected readonly abierto = signal(false);
  protected readonly iniciales = iniciales;

  protected cerrar(): void {
    this.abierto.set(false);
    this.cerrarSesion.emit();
  }
}
